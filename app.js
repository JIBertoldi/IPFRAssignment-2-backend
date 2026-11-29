import crypto from 'node:crypto';
import fs from 'node:fs/promises';

import bodyParser from 'body-parser';
import express from 'express';

const app = express();

app.use(express.static('images'));
app.use(bodyParser.json());

// CORS

// CORS
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');

  res.setHeader(
    'Access-Control-Allow-Methods',
    'GET, PUT, POST, DELETE, OPTIONS'
  );

  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});

app.get('/places', async (req, res) => {
  const fileContent = await fs.readFile('./data/places.json');

  const placesData = JSON.parse(fileContent);

  res.status(200).json({ places: placesData });
});

app.put('/user-places/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { places } = req.body;

    if (!Array.isArray(places)) {
      return res.status(400).json({ message: 'Places must be an array.' });
    }

    const fileContent = await fs.readFile('./data/user-places.json', 'utf8');
    const userPlaces = JSON.parse(fileContent);

    userPlaces[userId] = places;

    await fs.writeFile(
      './data/user-places.json',
      JSON.stringify(userPlaces, null, 2)
    );

    res.status(200).json({ message: 'User places updated!' });
  } catch (error) {
    console.error('Unable to update user places:', error);
    res.status(500).json({ message: 'Unable to update user places.' });
  }
});

app.get('/user-places/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const fileContent = await fs.readFile('./data/user-places.json', 'utf8');
    const userPlaces = JSON.parse(fileContent);

    res.status(200).json({
      places: userPlaces[userId] ?? []
    });
  } catch (error) {
    console.error('Unable to fetch user places:', error);
    res.status(500).json({ message: 'Unable to fetch user places.' });
  }
});

// users

// Registro de usuario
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

//Lista de usuarios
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



//Eliminar usuario
app.delete('/user/:userId', async (req, res) => {
  const { userId } = req.params;

  try {
    const usersContent = await fs.readFile('./data/users.json', 'utf8');
    const users = JSON.parse(usersContent);

    const userIndex = users.findIndex((user) => user.id === userId);

    if (userIndex === -1) {
      return res.status(404).json({ message: 'User not found!' });
    }

    users.splice(userIndex, 1);

    await fs.writeFile(
      './data/users.json',
      JSON.stringify(users, null, 2)
    );
    const userPlacesContent = await fs.readFile(
      './data/user-places.json',
      'utf8'
    );

    const userPlaces = JSON.parse(userPlacesContent);

    delete userPlaces[userId];

    await fs.writeFile(
      './data/user-places.json',
      JSON.stringify(userPlaces, null, 2)
    );

    res.status(200).json({ message: 'User and user places deleted!' });

  } catch (error) {
    console.error('Unable to delete user:', error);
    res.status(500).json({ message: 'Unable to delete user.' });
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