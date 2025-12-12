import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import PDFBookViewer from './component/pdfview'
import FlipBook from './component/pdfview'
import PDFFlipBook from './component/pdfview'

function App() {
  const [count, setCount] = useState(0)

  return (
    
    <div style={{width:'100%'}}>
       <PDFFlipBook
    />
    </div>
  )
}

export default App
