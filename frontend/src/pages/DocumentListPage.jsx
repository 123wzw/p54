import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Card,
  List,
  Button,
  Space,
  Tag,
  Typography,
  Empty,
  Spin,
  message,
  Popconfirm,
  Pagination,
} from 'antd'
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  EyeOutlined,
  FilePdfOutlined,
  CheckCircleOutlined,
  LoadingOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons'
import { documentApi } from '../api/index.js'
import dayjs from 'dayjs'

const { Title, Text } = Typography

function DocumentListPage() {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const fetchDocuments = async () => {
    setLoading(true)
    try {
      const response = await documentApi.list((page - 1) * pageSize, pageSize)
      setDocuments(response.data)
      setTotal(response.headers['x-total-count'] || 0)
    } catch (error) {
      console.error('Failed to fetch documents:', error)
      message.error('获取文档列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDocuments()
  }, [page, pageSize])

  const handleDelete = async (id) => {
    try {
      await documentApi.delete(id)
      message.success('删除成功')
      fetchDocuments()
    } catch (error) {
      console.error('Failed to delete document:', error)
      message.error('删除失败')
    }
  }

  const getStatusTag = (status) => {
    const statusMap = {
      pending: { color: 'default', text: '等待中', icon: <LoadingOutlined /> },
      processing: { color: 'processing', text: '处理中', icon: <LoadingOutlined /> },
      completed: { color: 'success', text: '已完成', icon: <CheckCircleOutlined /> },
      failed: { color: 'error', text: '失败', icon: <CloseCircleOutlined /> },
    }
    const config = statusMap[status] || statusMap.pending
    return (
      <Tag icon={config.icon} color={config.color}>
        {config.text}
      </Tag>
    )
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <Space style={{ marginBottom: 24 }}>
        <Link to="/">
          <Button icon={<ArrowLeftOutlined />}>返回首页</Button>
        </Link>
        <Link to="/upload">
          <Button type="primary">上传新文档</Button>
        </Link>
      </Space>

      <Card
        style={{
          background: '#fff',
          border: '1px solid #d4c5a9',
        }}
      >
        <Title level={3} style={{ color: '#333' }}>
          文档列表
        </Title>

        <Spin spinning={loading}>
          {documents.length > 0 ? (
            <>
              <List
                dataSource={documents}
                renderItem={(doc) => (
                  <List.Item
                    key={doc.id}
                    style={{
                      padding: '16px 0',
                      borderBottom: '1px solid #f0f0f0',
                    }}
                    actions={[
                      <Space key="actions">
                        <Link to={`/proofreading/${doc.id}`}>
                          <Button
                            type="primary"
                            icon={<EyeOutlined />}
                            size="small"
                            disabled={doc.status !== 'completed'}
                          >
                            校对
                          </Button>
                        </Link>
                        <Popconfirm
                          title="确定删除此文档？"
                          description="删除后不可恢复"
                          onConfirm={() => handleDelete(doc.id)}
                          okText="删除"
                          cancelText="取消"
                        >
                          <Button
                            danger
                            icon={<DeleteOutlined />}
                            size="small"
                          />
                        </Popconfirm>
                      </Space>,
                    ]}
                  >
                    <List.Item.Meta
                      avatar={<FilePdfOutlined style={{ fontSize: 32, color: '#8b7355' }} />}
                      title={
                        <Space>
                          <Text strong style={{ color: '#333' }}>
                            {doc.filename}
                          </Text>
                          {getStatusTag(doc.status)}
                        </Space>
                      }
                      description={
                        <Space>
                          <Text type="secondary">共 {doc.total_pages} 页</Text>
                          <Text type="secondary">
                            创建于 {dayjs(doc.created_at).format('YYYY-MM-DD HH:mm:ss')}
                          </Text>
                        </Space>
                      }
                    />
                  </List.Item>
                )}
              />
              <div style={{ textAlign: 'center', marginTop: 24 }}>
                <Pagination
                  current={page}
                  pageSize={pageSize}
                  total={total}
                  onChange={(p, ps) => {
                    setPage(p)
                    setPageSize(ps)
                  }}
                  showSizeChanger
                  showTotal={(total) => `共 ${total} 个文档`}
                />
              </div>
            </>
          ) : (
            !loading && (
              <Empty
                description={
                  <Space direction="vertical">
                    <Text>暂无文档</Text>
                    <Link to="/upload">
                      <Button type="primary">上传第一个文档</Button>
                    </Link>
                  </Space>
                }
              />
            )
          )}
        </Spin>
      </Card>
    </div>
  )
}

export default DocumentListPage
