import App from './app';

// Start the application
const app = new App();
app.start().catch((error) => {
  console.error('Failed to start the application:', error);
  process.exit(1);
});

export default app;