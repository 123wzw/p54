import React from 'react'
import { Link } from 'react-router-dom'
import { Card, Button, Space, Typography, Row, Col } from 'antd'
import { UploadOutlined, BookOutlined, TeamOutlined } from '@ant-design/icons'

const { Title, Paragraph } = Typography

function HomePage() {
  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div
        style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: 'linear-gradient(135deg, #8b7355 0%, #a08060 100%)',
          borderRadius: 12,
          marginBottom: 40,
          color: '#fff',
        }}
      >
        <Title
          level={1}
          style={{
            color: '#fff',
            fontFamily: "'KaiTi', 'STKaiti', serif",
            marginBottom: 16,
          }}
        >
          古籍OCR校对系统
        </Title>
        <Paragraph
          style={{
            color: 'rgba(255,255,255,0.9)',
            fontSize: 16,
            maxWidth: 600,
            margin: '0 auto 32px',
          }}
        >
          基于OCR技术的古籍数字化校对平台，支持多人协同校对、实时编辑同步
        </Paragraph>
        <Space size="large">
          <Link to="/upload">
            <Button type="primary" size="large" icon={<UploadOutlined />}>
              上传古籍
            </Button>
          </Link>
          <Link to="/documents">
            <Button size="large" icon={<BookOutlined />}>
              浏览文档
            </Button>
          </Link>
        </Space>
      </div>

      <Row gutter={[24, 24]}>
        <Col xs={24} md={8}>
          <Card
            hoverable
            style={{
              textAlign: 'center',
              background: '#fff',
              border: '1px solid #d4c5a9',
            }}
          >
            <UploadOutlined style={{ fontSize: 48, color: '#8b7355' }} />
            <Title level={4} style={{ marginTop: 16, color: '#333' }}>
              PDF上传
            </Title>
            <Paragraph style={{ color: '#666' }}>
              上传古籍扫描件PDF，系统自动进行OCR文字识别
            </Paragraph>
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card
            hoverable
            style={{
              textAlign: 'center',
              background: '#fff',
              border: '1px solid #d4c5a9',
            }}
          >
            <BookOutlined style={{ fontSize: 48, color: '#8b7355' }} />
            <Title level={4} style={{ marginTop: 16, color: '#333' }}>
              竖排展示
            </Title>
            <Paragraph style={{ color: '#666' }}>
              按照古籍竖排格式展示识别结果，还原古籍原貌
            </Paragraph>
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card
            hoverable
            style={{
              textAlign: 'center',
              background: '#fff',
              border: '1px solid #d4c5a9',
            }}
          >
            <TeamOutlined style={{ fontSize: 48, color: '#8b7355' }} />
            <Title level={4} style={{ marginTop: 16, color: '#333' }}>
              协同校对
            </Title>
            <Paragraph style={{ color: '#666' }}>
              支持多人同时校对同一页，实时同步光标位置和修改内容
            </Paragraph>
          </Card>
        </Col>
      </Row>

      <Card
        style={{
          marginTop: 40,
          background: '#fff',
          border: '1px solid #d4c5a9',
        }}
      >
        <Title level={3} style={{ color: '#333', textAlign: 'center' }}>
          使用说明
        </Title>
        <Row gutter={[24, 16]}>
          <Col xs={24} md={12}>
            <div style={{ padding: 16 }}>
              <div
                style={{
                  fontWeight: 'bold',
                  color: '#8b7355',
                  marginBottom: 8,
                }}
              >
                1. 上传古籍
              </div>
              <div style={{ color: '#666' }}>
                点击"上传古籍"按钮，选择古籍扫描件PDF文件进行上传
              </div>
            </div>
          </Col>
          <Col xs={24} md={12}>
            <div style={{ padding: 16 }}>
              <div
                style={{
                  fontWeight: 'bold',
                  color: '#8b7355',
                  marginBottom: 8,
                }}
              >
                2. OCR识别
              </div>
              <div style={{ color: '#666' }}>
                系统自动调用OCR引擎识别文字，支持繁体和简体中文
              </div>
            </div>
          </Col>
          <Col xs={24} md={12}>
            <div style={{ padding: 16 }}>
              <div
                style={{
                  fontWeight: 'bold',
                  color: '#8b7355',
                  marginBottom: 8,
                }}
              >
                3. 开始校对
              </div>
              <div style={{ color: '#666' }}>
                进入校对页面，按照竖排格式查看识别结果
              </div>
            </div>
          </Col>
          <Col xs={24} md={12}>
            <div style={{ padding: 16 }}>
              <div
                style={{
                  fontWeight: 'bold',
                  color: '#8b7355',
                  marginBottom: 8,
                }}
              >
                4. 修改错字
              </div>
              <div style={{ color: '#666' }}>
                点击需要修改的文字，输入正确的字符
              </div>
            </div>
          </Col>
          <Col xs={24} md={12}>
            <div style={{ padding: 16 }}>
              <div
                style={{
                  fontWeight: 'bold',
                  color: '#8b7355',
                  marginBottom: 8,
                }}
              >
                5. 添加句读
              </div>
              <div style={{ color: '#666' }}>
                右键点击字符位置，可添加标点符号
              </div>
            </div>
          </Col>
          <Col xs={24} md={12}>
            <div style={{ padding: 16 }}>
              <div
                style={{
                  fontWeight: 'bold',
                  color: '#8b7355',
                  marginBottom: 8,
                }}
              >
                6. 实时同步
              </div>
              <div style={{ color: '#666' }}>
                所有修改实时同步，可看到其他校对者的光标位置
              </div>
            </div>
          </Col>
        </Row>
      </Card>
    </div>
  )
}

export default HomePage
