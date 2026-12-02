import React from 'react'
import ReactDOM from 'react-dom/client'
import { storeName } from '../shared/store.js'
import './index.css'
import './shop.css'

const isAdmin = /^\/admin\/?$/.test(window.location.pathname)
const Page = React.lazy(() => isAdmin ? import('./Admin.jsx') : import('./App.jsx'))
if (isAdmin) document.title = 'Fabric Dashboard | ' + storeName

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <React.Suspense fallback={null}>
      <Page />
    </React.Suspense>
  </React.StrictMode>,
)
