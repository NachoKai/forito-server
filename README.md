
# Forito ✨

Forito is a place where you can spit out your ideas ✍️


## Link

https://forito.vercel.app/


## Run Locally

Clone the project

```bash
  git clone https://github.com/NachoKai/forito-server
```

Go to the project directory

```bash
  cd forito-server
```

Install dependencies

```bash
  yarn install
```

Copy the environment variables

```bash
  cp .env.example .env
```

Start the Server in development mode

```bash
  yarn start:dev
```

Or build and start in production mode

```bash
  yarn build
  yarn start:prod
```

Runs the app in the development mode.
Open [http://localhost:5000](http://localhost:5000) to view it in the browser.

The page will reload if you make edits.
You will also see any lint errors in the console.

## Running Tests

To run tests, run the following command

```bash
  yarn test
```

To run tests with coverage

```bash
  yarn test:cov
```

## Deploy on Vercel

This repository is a NestJS API. Vercel detects `src/main.ts` and deploys the app as one serverless function.

1. Push this repository to GitHub (`NachoKai/forito-server`).
2. Go to [vercel.com/new](https://vercel.com/new), import the repository and click **Deploy**.
3. In **Settings → Environment Variables**, add:
   - `MONGODB_URI` - MongoDB connection string (in MongoDB Atlas, allow access from any IP: `0.0.0.0/0`)
   - `SECRET` - JWT secret key
   - `SALT` - Bcrypt salt rounds (default: 12)
   - `NODE_ENV` = `production`
   - `CORS_ORIGIN` - URL of your frontend (for example `https://forito.vercel.app`)
   - `THROTTLE_TTL` - Rate limit time window in seconds (default: 60)
   - `THROTTLE_LIMIT` - Rate limit max requests per window (default: 100)
   - `B2_KEY_ID` - Backblaze B2 application key ID
   - `B2_APPLICATION_KEY` - Backblaze B2 application key
   - `B2_BUCKET_ID` - Backblaze B2 bucket ID
   - `B2_BUCKET_NAME` - Backblaze B2 bucket name (bucket must be public)
4. Redeploy after adding the variables.

After that, every push to `main` creates a new production deployment and every pull request gets a preview URL.

Production URL: https://forito-server.vercel.app

Health check: https://forito-server.vercel.app/api/health

## Environment Variables

To run this project, you will need to add the following environment variables to your .env file

`PORT` - Server port (default: 5000)
`MONGODB_URI` - MongoDB connection string
`SECRET` - JWT secret key
`SALT` - Bcrypt salt rounds (default: 12)
`THROTTLE_TTL` - Rate limit time window in seconds (default: 60)
`THROTTLE_LIMIT` - Rate limit max requests per window (default: 100)
`B2_KEY_ID` - Backblaze B2 application key ID
`B2_APPLICATION_KEY` - Backblaze B2 application key
`B2_BUCKET_ID` - Backblaze B2 bucket ID
`B2_BUCKET_NAME` - Backblaze B2 bucket name

## Image Uploads

Images are stored in a Backblaze B2 bucket. Send a `multipart/form-data` request with the field `file` to `POST /api/uploads` and a valid `Authorization: Bearer <token>` header. The response is `{ url, name, id }`. Pass that object as `selectedFile` when you create or update a post.

## Tech Stack

NestJS, TypeScript, MongoDB, Mongoose, JWT, Passport, Class Validator


## Feedback

If you have any feedback, please reach out to me at ignacio.caiafa@gmail.com


## Contributing

Contributions are always welcome! [Project Kanban Board](https://github.com/NachoKai/forito/projects/1)


## Authors

- [@NachoKai](https://www.github.com/NachoKai)


## 🚀 About Me

Hi, I'm Nacho! 👋 I'm a software developer from Argentina 🇦🇷


## License

[MIT](https://github.com/NachoKai/forito/blob/main/LICENSE)
