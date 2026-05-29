import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Card, Upload, Button, Progress, message, Space, Typography, Alert } from 'antd'
import { InboxOutlined, ArrowLeftOutlined, FilePdfOutlined } from '@ant-design/icons'
import { documentApi } from '../api/index.js'

const { Title, Text } = Typography
const { Dragger } = Upload

function UploadPage() {
  const navigate = useNavigate()
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [uploadedDoc, setUploadedDoc] = useState(null)

  const handleUpload = async (file) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      message.error('只支持PDF文件上传')
      return false
    }

    setUploading(true)
    setProgress(0)

    try {
      const response = await documentApi.upload(file, (event) => {
        if (event.total) {
          const percent = Math.round((event.loaded / event.total) * 100)
          setProgress(percent)
        }
      })

      setUploadedDoc(response.data)
      message.success('文件上传成功，OCR处理中...')
    } catch (error) {
      console.error('Upload failed:', error)
      message.error(error.response?.data?.detail || '文件上传失败')
    } finally {
      setUploading(false)
    }

    return false
  }

  const uploadProps = {
    name: 'file',
    accept: '.pdf',
    showUploadList: false,
    beforeUpload: handleUpload,
    disabled: uploading,
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <Space style={{ marginBottom: 24 }}>
        <Link to="/">
          <Button icon={<ArrowLeftOutlined />}>返回首页</Button>
        </Link>
      </Space>

      <Card
        style={{
          background: '#fff',
          border: '1px solid #d4c5a9',
        }}
      >
        <Title level={3} style={{ textAlign: 'center', color: '#333' }}>
          上传古籍扫描件
        </Title>
        <Text type="secondary" style={{ display: 'block', textAlign: 'center', marginBottom: 24 }}>
          上传PDF格式的古籍扫描件，系统将自动进行OCR文字识别
        </Text>

        {!uploadedDoc ? (
          <Dragger {...uploadProps} style={{ padding: '40px 20px' }}>
            <p className="ant-upload-drag-icon">
              <InboxOutlined style={{ fontSize: 48, color: '#8b7355' }} />
            </p>
            <p className="ant-upload-text" style={{ color: '#333', fontSize: 16 }}>
              点击或拖拽PDF文件到此区域上传
            </p>
            <p className="ant-upload-hint" style={{ color: '#999' }}>
              支持单文件上传，仅支持PDF格式
            </p>
          </Dragger>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <FilePdfOutlined style={{ fontSize: 64, color: '#52c41a' }} />
            <div style={{ marginTop: 16, fontSize: 16, color: '#333' }}>
              文件上传成功！
            </div>
            <div style={{ color: '#666', marginTop: 8 }}>
              文件名: {uploadedDoc.filename}
            </div>
            <div style={{ color: '#666' }}>
              页数: {uploadedDoc.total_pages}
            </div>
            <div style={{ color: '#666' }}>
              状态: {uploadedDoc.status === 'completed' ? '处理完成' : uploadedDoc.status}
            </div>
            <Space style={{ marginTop: 24 }}>
              <Link to="/documents">
                <Button type="primary">查看文档列表</Button>
              </Link>
              <Button
                onClick={() => {
                  setUploadedDoc(null)
                  setProgress(0)
                }}
              >
                继续上传
              </Button>
            </Space>
          </div>
        )}

        {uploading && (
          <div style={{ marginTop: 24 }}>
            <Progress percent={progress} status="active" />
            <Alert
              type="info"
              showIcon
              message="文件上传和OCR处理中，请耐心等待..."
              style={{ marginTop: 16 }}
            />
          </div>
        )}
      </Card>

      <Card
        style={{
          marginTop: 24,
          background: '#fff',
          border: '1px solid #d4c5a9',
        }}
      >
        <Title level={4} style={{ color: '#333' }}>
          上传说明
        </Title>
        <ul style={{ color: '#666', lineHeight: 2 }}>
          <li>支持PDF格式的古籍扫描件</li>
          <li>建议扫描分辨率不低于300DPI以获得更好的识别效果</li>
          <li>上传后系统自动进行OCR识别，大文件可能需要较长时间</li>
          <li>识别完成后可在文档列表中查看和校对</li>
        </ul>
      </Card>
    </div>
  )
}

export default UploadPage
