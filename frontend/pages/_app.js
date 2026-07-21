// pages/_app.js
import '../src/App.css';
// Ne pas importer ProgressDashboard.css ici (on utilise le module)

function MyApp({ Component, pageProps }) {
  return <Component {...pageProps} />;
}

export default MyApp;
