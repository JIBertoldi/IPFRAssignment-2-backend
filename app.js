import crypto from 'node:crypto';
import fs from 'node:fs/promises';

import bodyParser from 'body-parser';
import express from 'express';

const app = express();

app.use(express.static('images'));
app.use(bodyParser.json());

// CORS

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); // allow all domains
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  next();
});

app.get('/places', async (req, res) => {
  const fileContent = await fs.readFile('./data/places.json');

  const placesData = JSON.parse(fileContent);

  res.status(200).json({ places: placesData });
});

app.get('/user-places', async (req, res) => {
  const fileContent = await fs.readFile('./data/user-places.json');

  const places = JSON.parse(fileContent);

  res.status(200).json({ places });
});

app.put('/user-places', async (req, res) => {
  const places = req.body.places;

  await fs.writeFile('./data/user-places.json', JSON.stringify(places));

  res.status(200).json({ message: 'User places updated!' });
});

// users

const derivePasswordHash = (password, salt) =>
  new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (error, derivedKey) => {
      if (error) {
        reject(error);
      } else {
        resolve(derivedKey);
      }
    });
  });

app.post('/user', async (req, res) => {
  const { name, password } = req.body;

  if (
    typeof name !== 'string' ||
    typeof password !== 'string' ||
    !name.trim() ||
    !password
  ) {
    return res.status(400).json({ message: 'Name and password are required!' });
  }

  const normalizedName = name.trim();

  try {
    const fileContent = await fs.readFile('./data/users.json');
    const users = JSON.parse(fileContent);

    if (users.some((existingUser) => existingUser.name === normalizedName)) {
      return res.status(409).json({ message: 'Name already exists!' });
    }

    const passwordSalt = crypto.randomBytes(16).toString('hex');
    const passwordHash = (await derivePasswordHash(password, passwordSalt)).toString('hex');

    users.push({ name: normalizedName, passwordHash, passwordSalt });

    await fs.writeFile('./data/users.json', JSON.stringify(users));

    res.status(201).json({
      message: 'User created!',
      user: { name: normalizedName }
    });
  } catch (error) {
    console.error('User registration failed:', error);
    res.status(500).json({ message: 'Unable to register user.' });
  }
});

app.post('/login', async (req, res) => {
  const { name, password } = req.body;

  if (
    typeof name !== 'string' ||
    typeof password !== 'string' ||
    !name.trim() ||
    !password
  ) {
    return res.status(400).json({ message: 'Name and password are required!' });
  }

  try {
    const fileContent = await fs.readFile('./data/users.json');
    const users = JSON.parse(fileContent);
    const user = users.find(
      (existingUser) => existingUser.name === name.trim()
    );

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password!' });
    }

    const passwordHash = await derivePasswordHash(password, user.passwordSalt);
    const storedPasswordHash = Buffer.from(user.passwordHash, 'hex');

    if (
      passwordHash.length !== storedPasswordHash.length ||
      !crypto.timingSafeEqual(passwordHash, storedPasswordHash)
    ) {
      return res.status(401).json({ message: 'Invalid email or password!' });
    }

    res.status(200).json({
      message: 'Login successful!',
      user: { name: user.name }
    });
  } catch (error) {
    console.error('Login failed:', error);
    res.status(500).json({ message: 'Unable to process login.' });
  }
});



// 404
app.use((req, res, next) => {
  if (req.method === 'OPTIONS') {
    return next();
  }
  res.status(404).json({ message: '404 - Not Found' });
});

app.listen(3000);
