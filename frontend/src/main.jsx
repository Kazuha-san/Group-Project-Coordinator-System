import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import DesignApp from './design_app.jsx'
import './index.css'

const params = new URLSearchParams(window.location.search)
const useDesignQuery = params.get('design') === 'true'
const useDesignPath = window.location.pathname === '/design' || window.location.pathname === '/design/'
const useDesign = useDesignQuery || useDesignPath

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {useDesign ? <DesignApp /> : <App />}
  </React.StrictMode>,
)
