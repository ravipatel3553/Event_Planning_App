import dotenv from 'dotenv';

export const configureEnv = (): void => {
  if (!process.env.NODE_ENV) {
    process.env.NODE_ENV = 'development';
  }
  dotenv.config();
};

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 4000),
  MONGO_URI: process.env.MONGO_URI || 'mongodb://localhost:27017/eventease',
  JWT_SECRET: process.env.JWT_SECRET || 'dev_secret_change_me',
  SENDGRID_API_KEY: process.env.SENDGRID_API_KEY || '',
  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || '',
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || '',
  TWILIO_FROM_NUMBER: process.env.TWILIO_FROM_NUMBER || '',
  CLIENT_BASE_URL: process.env.CLIENT_BASE_URL || 'http://localhost:19006'
}; 