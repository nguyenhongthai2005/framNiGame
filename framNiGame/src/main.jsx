import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// ⚠️ QUAN TRỌNG: Không dùng <StrictMode> vì nó sẽ gọi useEffect 2 lần trong
// môi trường dev, khiến Phaser Game bị khởi tạo 2 lần và crash.
createRoot(document.getElementById('root')).render(
  <App />
)
