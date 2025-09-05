import express from 'express';
import dotenv from 'dotenv';
import { connectDb } from './database/db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT

app.get('/', (req, res) => {
    res.send('Hello World!');
});

import userRoutes from './routes/user.js'

app.use('/api', userRoutes)

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    connectDb();
});