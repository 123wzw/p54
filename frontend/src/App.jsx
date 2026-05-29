import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from 'antd'
import HomePage from './pages/HomePage.jsx'
import UploadPage from './pages/UploadPage.jsx'
import DocumentListPage from './pages/DocumentListPage.jsx'
import ProofreadingPage from './pages/ProofreadingPage.jsx'
import UserLogin from './components/UserLogin.jsx'
import { useUser } from './contexts/UserContext.jsx'

const { Header, Content } = Layout

function App() {
  const { user } = useUser()

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header
        style={{
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
        }}
      >
        <div
          style={{
            color: '#e8dcc0',
            fontSize: '20px',
            fontWeight: 'bold',
            fontFamily: "'KaiTi', 'STKaiti', serif",
          }}
        >
          古籍OCR校对系统
        </div>
        <UserLogin />
      </Header>
      <Content style={{ padding: '24px', background: '#f5f0e8' }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/documents" element={<DocumentListPage />} />
          <Route
            path="/proofreading/:pageId"
            element={user ? <ProofreadingPage /> : <Navigate to="/" />}
          />
        </Routes>
      </Content>
    </Layout>
  )
}

export default App
