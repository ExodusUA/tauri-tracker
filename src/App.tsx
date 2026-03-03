import { ClerkProvider } from '@clerk/clerk-react';
import env from "react-dotenv";
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import SignUp from './pages/signup';
import SSOCallback from './pages/sso-callback';
import Tracker from './pages/tracker';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';



function App() {

  return (
    <ClerkProvider publishableKey={env.REACT_APP_CLERK_PUBLISHABLE_KEY} afterSignOutUrl={'/'}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Tracker />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/sso-callback" element={<SSOCallback />} />
        </Routes>
      </BrowserRouter>
      <ToastContainer
        position='top-right'
        autoClose={5000}
        className={'!w-[400px]'}
        hideProgressBar={false}
        closeOnClick={true}
        pauseOnHover={true}
        draggable={false}
      />
    </ClerkProvider>

  );
}

export default App;


/*
<div className="App">

          <button onClick={startInterval}>Start</button>
          <button onClick={stopInterval}>Stop</button>
          <div>

            <h2>mouse click: {stauts[0]}</h2>
            <h2>mouse move: {stauts[1]}</h2>
            <h2>keyboard press: {stauts[2]}</h2>
          </div>
        </div>

 */