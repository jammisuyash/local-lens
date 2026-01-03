# LocalLens

LocalLens is a community-powered web application designed to connect neighbors and improve local communities. It allows users to report and track local issues, discover events, share news, and coordinate volunteer efforts.

Built with Next.js, Firebase, and Google's Generative AI, LocalLens provides a modern and responsive platform for civic engagement.

## Key Features

- **Geo-tagged Posts**: Create posts for issues, events, or news with precise location data.
- **AI-Powered Prioritization**: An AI model automatically assesses the urgency of new issues to help highlight what's most critical.
- **Dynamic Feeds**: Switch between a "Nearby" feed, which shows posts within a 10km radius, and a "Global" feed.
- **Advanced Sorting**: Sort the feed by AI-determined priority, latest activity, upvote count, or distance.
- **Community Interaction**: Users can upvote posts to boost their visibility or volunteer to help resolve issues.
- **Volunteer Hub**: Registered volunteers can create and join teams to tackle local challenges together.
- **User Authentication**: Secure sign-up and login with email/password or phone number (OTP).
- **User Profiles**: Users can complete their profile with a name, contact info, and an avatar.

## Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (with App Router)
- **Database & Auth**: [Firebase](https://firebase.google.com/) (Firestore, Authentication)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) & [ShadCN UI](https://ui.shadcn.com/)
- **Generative AI**: [Genkit](https://firebase.google.com/docs/genkit) (with Google's Gemini models)
- **Location Services**: Browser Geolocation API

## Getting Started

To run this project on your local machine, follow these steps.

### Prerequisites

Make sure you have [Node.js](https://nodejs.org/) (version 18 or later) and `npm` installed on your computer.

### Installation

1.  **Clone the repository:**
    ```bash
    git clone <your-repository-url>
    cd <repository-name>
    ```

2.  **Install dependencies:**
    Open a terminal in the project's root directory and run the following command to install all the necessary packages:
    ```bash
    npm install
    ```

3.  **Set up Firebase:**
    This project is configured to work with Firebase. You will need to create a Firebase project and get your own configuration object to connect the application to your backend.

### Running the Development Server

Once the installation is complete, you can start the local development server:

```bash
npm run dev
```

This will start the application on `http://localhost:9002`. You can open this URL in your web browser to see the app running.
