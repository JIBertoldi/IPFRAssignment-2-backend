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
  const { name } = req.body;

  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ message: 'Name is required!' });
  }

  const normalizedName = name.trim();

  try {
    const fileContent = await fs.readFile('./data/users.json', 'utf8');
    const users = JSON.parse(fileContent);

    if (users.some((existingUser) => existingUser.name === normalizedName)) {
      return res.status(409).json({ message: 'Name already exists!' });
    }

    const newUser = {
      id: crypto.randomUUID(),
      name: normalizedName
    };

    users.push(newUser);

    await fs.writeFile('./data/users.json', JSON.stringify(users, null, 2));

    res.status(201).json({
      message: 'User created!',
      user: newUser
    });
  } catch (error) {
    console.error('User registration failed:', error);
    res.status(500).json({ message: 'Unable to register user.' });
  }
});



app.get('/users', async (req, res) => {
  try {
    const fileContent = await fs.readFile('./data/users.json');
    const users = JSON.parse(fileContent);

    res.status(200).json({ users });
  } catch (error) {
    console.error('Unable to fetch users:', error);
    res.status(500).json({ message: 'Unable to fetch users.' });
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
