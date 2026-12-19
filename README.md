# CampusEats

A canteen ordering website. Students order food online and the kitchen prepares it and marks it ready.

## Stack

- Frontend: HTML, CSS and JavaScript
- Backend: Node.js and Express
- Database: MongoDB with Mongoose

## Run the app

You need Node.js 18 or newer and MongoDB running on this computer.

1. Install the packages: `npm install`
2. Create the settings file: `copy .env.example .env` on Windows, or `cp .env.example .env` on Mac and Linux. Change `SESSION_SECRET` to any long random text.
3. Add the admin account and the menu: `npm run seed`
4. Set up the admin's one-time codes: `npm run otp`, then follow the steps it shows
5. Start the app: `npm start`
6. Open http://localhost:3000

If MongoDB is not running on Windows, open Command Prompt as administrator and run `net start MongoDB`.

## Admin login

- Email: `admin@campuseats.com`
- Password: `admin123`
- Code: the 6-digit code from your authenticator app

The admin login needs a code from an app such as Google Authenticator. `npm run otp` creates a secret key, saves it in `.env` and shows it, so you can add it to the app with "Enter a setup key". If you lose the phone, delete the `ADMIN_OTP_SECRET` value in `.env`, run `npm run otp` again and restart the app.

Students create their own account on the sign-up page.

## Database setup

`seed.js` creates the admin account and the 10 menu items. It is safe to run again, because it adds only what is missing and never deletes orders.

## Project structure

| Folder or file | What it does |
| --- | --- |
| `server.js` | Connects to MongoDB, sets up sessions, routes and pages |
| `seed.js` | Adds the admin account and the menu |
| `otp-setup.js` | Creates the admin's OTP key |
| `models/` | Database collections: users, menu items, orders and the order number counter |
| `routes/` | The API: login, menu, student orders and admin |
| `middleware/auth.js` | Blocks users who are logged out or have the wrong role |
| `utils/validate.js` | Checks all form input on the backend |
| `views/` | HTML pages |
| `public/` | CSS, JavaScript, images and the font |

## Credits

The Bricolage Grotesque font is used under the SIL Open Font License (`public/fonts/LICENSE.txt`).
