import dotenv from 'dotenv';

dotenv.config();

export const ENV_VAR = {
    PORT: process.env.PORT || 5000,
    MONGO_URI: process.env.MONGODB_URI,
    JWT_SECRET: process.env.JWT_SECRET,  
    NODE_ENV: process.env.NODE_ENV ,
    TMDB_API_KEY: process.env.TMDB_API_KEY,
    CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT || 587,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    EMAIL_FROM: process.env.EMAIL_FROM || 'WorldFLIX <no-reply@worldflix.app>',
};
