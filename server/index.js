const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { start } = require('repl');

const app = express();
const JWT_SECRET = 'dev-secret-please-change';

const authMiddleware = (req,res,next) => {
  const authHeader = req.headers.authorization;
  if(!authHeader){
    return res.status(401).json({ message: '未登录' });
  }
  const token = authHeader.split(' ')[1];

  try{
    const payload = jwt.verify(token,JWT_SECRET);
    req.user = payload;
    next();
  }catch(err){
    return res.status(401).json({message : 'token 无效或过期'});
  }
}
  


app.use(cors());
app.use(express.json());

const db = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'db.json'), 'utf-8'));
const users = db.users.map((u) => ({
  ...u,
  passwordHash: bcrypt.hashSync(u.password, 10),
}));

app.get('/hello', (req, res) => {
  res.json({ message: 'hello from Node' });
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  const user = users.find((u) => u.username === username);
  if (!user) {
    return res.status(401).json({ message: '用户名或密码错误' });
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ message: '用户名或密码错误' });
  }
  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
  res.json({
    token,
    user: { id: user.id, username: user.username, email: user.email, role: user.role },
  });
});

app.get('/api/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

//Products
//读取products
app.get('/api/products', authMiddleware, (req, res) => {
  res.json(db.products);
});
//新增product
app.post('/api/products', authMiddleware, (req, res) => {
  const { name, priceCents, image, rating, stock, keywords } = req.body;
  if (!name || !priceCents) {
    return res.status(400).json({ message: '商品名称和价格不能为空' });
  }
  const newProduct = {
    id:Date.now().toString(),
    name,
    priceCents,
    image: image || '',
    rating: rating || { stars: 0, count: 0 },
    stock: stock ?? 0,
    keywords: keywords || [],
  }
  db.products.push(newProduct);
  fs.writeFileSync(
    path.join(__dirname, '..', 'db.json'),
    JSON.stringify(db, null, 2),
    'utf-8'
  );
  res.status(201).json(newProduct);
});
//修改
app.patch('/api/products/:id', authMiddleware, (req, res) => {
  const id = req.params.id;

  const product = db.products.find((p) => p.id === id);
  if (!product) {
    return res.status(404).json({ message: '商品不存在' });
  }
  Object.assign(product, req.body);
  fs.writeFileSync(
    path.join(__dirname, '..', 'db.json'),
    JSON.stringify(db, null, 2),
    'utf-8'
  );
  res.json(product);
});
//删除
app.delete('/api/products/:id', authMiddleware, (req, res) => {
  const id = req.params.id;

  const index = db.products.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ message: '商品不存在' });
  }
  db.products.splice(index, 1)
  fs.writeFileSync(
    path.join(__dirname, '..', 'db.json'),
    JSON.stringify(db, null, 2),
    'utf-8'
  );
  res.json({ message: '删除成功' });
});


//读取orders
app.get('/api/orders', authMiddleware, (req, res) => {
  res.json(db.orders);
});
//删除order
app.delete('/api/orders/:id', authMiddleware, (req, res) => {
  const id = req.params.id;

  const index = db.orders.findIndex((o) => o.id === id);
  if (index === -1) {
    return res.status(404).json({ message: '订单不存在' });
  }
  db.orders.splice(index, 1)
  
  fs.writeFileSync(
    path.join(__dirname, '..', 'db.json'),
    JSON.stringify(db, null, 2),
    'utf-8'
  );
  res.json({ message: '删除成功' });
});
//修改 order
app.patch('/api/orders/:id', authMiddleware, (req, res) => {
  const id = req.params.id;

  const order = db.orders.find((o) => o.id === id);
  if (!order) {
    return res.status(404).json({ message: '订单不存在' });
  }
  Object.assign(order, req.body);
  fs.writeFileSync(
    path.join(__dirname, '..', 'db.json'),
    JSON.stringify(db, null, 2),
    'utf-8'
  );
  res.json(order);
});

//读取users
app.get('/api/users', authMiddleware, (req, res) => {
  const safeUsers = db.users.map((u) => ({
    id: u.id,
    username: u.username,
    email: u.email,
    role: u.role,
    status: u.status,
  }))
  res.json(safeUsers);
});
//新增user
app.post('/api/users', authMiddleware, (req, res) => {
  const { username, password, email, role, status } = req.body;
  if (!username || !password || !email || !role || !status) {
    return res.status(400).json({ message: '用户名、密码、邮箱、角色和状态不能为空' });
  }
  if (users.find((u) => u.username === username)) {
    return res.status(400).json({ message: '用户名已存在' });
  }
  const newUser = {
    id: Date.now().toString(),
    username,
    password,
    email,
    role,
    status,
  };
  db.users.push(newUser);
  users.push({ ...newUser, passwordHash: bcrypt.hashSync(password, 10) });
  fs.writeFileSync(
    path.join(__dirname, '..', 'db.json'),
    JSON.stringify(db, null, 2),
    'utf-8'
  );
  res.status(201).json({ id: newUser.id, username, email, role, status });
});
app.put('/api/users/:id', authMiddleware, (req, res) => {
  const id = req.params.id;
  const user = db.users.find((u) => u.id === id);
  if (!user) {
    return res.status(404).json({ message: '用户不存在' });
  }
  const { password, ...rest } = req.body;
  Object.assign(user, rest);
  if (password) {
    user.password = password;
  }
  const memUser = users.find((u) => u.id === id);
  if (memUser) {
    Object.assign(memUser, rest);
    if (password) {
      memUser.passwordHash = bcrypt.hashSync(password, 10);
    }
  }
  fs.writeFileSync(
    path.join(__dirname, '..', 'db.json'),
    JSON.stringify(db, null, 2),
    'utf-8'
  );
  res.json({ id: user.id, username: user.username, email: user.email, role: user.role, status: user.status });
});
//删除user
app.delete('/api/users/:id', authMiddleware, (req, res) => {
  const id = req.params.id;

  const index = db.users.findIndex((u) => u.id === id);
  if (index === -1) {
    return res.status(404).json({ message: '用户不存在' });
  }
  db.users.splice(index, 1);
  const memIndex = users.findIndex((u) => u.id === id);
  if (memIndex !== -1) {
    users.splice(memIndex, 1);
  };
  fs.writeFileSync(
    path.join(__dirname, '..', 'db.json'),
    JSON.stringify(db, null, 2),
    'utf-8'
  );
  res.json({ message: '删除成功' });
});


//读取logs
app.get('/api/logs', authMiddleware, (req, res) => {
  res.json(db.logs);
});
//新增log
app.post('/api/logs', authMiddleware, (req, res) => {
  const { operator, action, target, detail, createdAt } = req.body;
  if (!action || !target) {
    return res.status(400).json({ message: '操作和目标不能为空' });
  }
  const newLog = {
    id: Date.now().toString(),
    operator: operator || req.user.username,
    action,
    target,
    detail: detail || '',
    createdAt: createdAt || new Date().toISOString(),
  };
  db.logs.push(newLog);
  fs.writeFileSync(
    path.join(__dirname, '..', 'db.json'),
    JSON.stringify(db, null, 2),
    'utf-8'
  );
  res.status(201).json(newLog);
});

app.listen(3002, () => {
  console.log('server on 3002');
});
