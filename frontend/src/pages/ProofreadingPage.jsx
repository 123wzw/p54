import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  Card,
  Button,
  Space,
  Typography,
  Input,
  Modal,
  Dropdown,
  message,
  Spin,
  Tag,
  Avatar,
  Tooltip,
  Drawer,
  List,
  Alert,
  Divider,
} from 'antd'
import {
  ArrowLeftOutlined,
  EditOutlined,
  HistoryOutlined,
  UserOutlined,
  SaveOutlined,
  CloseOutlined,
} from '@ant-design/icons'
import { useUser } from '../contexts/UserContext.jsx'
import { proofreadingApi, documentApi } from '../api/index.js'
import VerticalTextEditor from '../components/VerticalTextEditor.jsx'
import dayjs from 'dayjs'

const { Title, Text } = Typography

const PUNCTUATION_OPTIONS = [
  { label: '句点', value: '。' },
  { label: '逗号', value: '，' },
  { label: '顿号', value: '、' },
  { label: '分号', value: '；' },
  { label: '冒号', value: '：' },
  { label: '问号', value: '？' },
  { label: '感叹号', value: '！' },
  { label: '引号左', value: '「' },
  { label: '引号右', value: '」' },
  { label: '书名号左', value: '《' },
  { label: '书名号右', value: '》' },
  { label: '删除', value: '' },
]

function ProofreadingPage() {
  const { pageId } = useParams()
  const navigate = useNavigate()
  const { user } = useUser()

  const [pageData, setPageData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [selectedChar, setSelectedChar] = useState('')
  const [isEditModalVisible, setIsEditModalVisible] = useState(false)
  const [isPunctuationModalVisible, setIsPunctuationModalVisible] = useState(false)
  const [punctuationPosition, setPunctuationPosition] = useState('after')
  const [editValue, setEditValue] = useState('')
  const [remoteCursors, setRemoteCursors] = useState([])
  const [activeUsers, setActiveUsers] = useState([])
  const [historyDrawerVisible, setHistoryDrawerVisible] = useState(false)
  const [historyList, setHistoryList] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [currentCursorPosition, setCurrentCursorPosition] = useState(0)
  const [confidenceData, setConfidenceData] = useState(null)
  const [isCandidateModalVisible, setIsCandidateModalVisible] = useState(false)
  const [candidateCharIndex, setCandidateCharIndex] = useState(null)
  const [candidateList, setCandidateList] = useState([])
  const [candidateLoading, setCandidateLoading] = useState(false)
  const [showConfidenceOverlay, setShowConfidenceOverlay] = useState(true)
  const [candidateConfidence, setCandidateConfidence] = useState(null)

  const wsRef = useRef(null)
  const reconnectTimeoutRef = useRef(null)
  const heartbeatRef = useRef(null)
  const isReconnecting = useRef(false)
  const currentCursorPositionRef = useRef(0)
  const handleWebSocketMessageRef = useRef(null)

  useEffect(() => {
    currentCursorPositionRef.current = currentCursorPosition
  }, [currentCursorPosition])

  const connectWebSocket = useCallback(() => {
    if (!user || !pageId) return
    if (isReconnecting.current) return

    isReconnecting.current = true

    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${wsProtocol}//${window.location.host}/ws/proofreading/${pageId}?user_id=${user.id}`

    try {
      wsRef.current = new WebSocket(wsUrl)

      wsRef.current.onopen = () => {
        console.log('WebSocket connected')
        isReconnecting.current = false

        heartbeatRef.current = setInterval(() => {
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(
              JSON.stringify({
                type: 'ping',
                data: { timestamp: Date.now() },
              })
            )
          }
        }, 30000)

        const savedPos = currentCursorPositionRef.current
        if (savedPos > 0) {
          wsRef.current.send(
            JSON.stringify({
              type: 'cursor_update',
              data: { position: savedPos },
            })
          )
        }
      }

      wsRef.current.onmessage = (event) => {
        const data = JSON.parse(event.data)
        if (handleWebSocketMessageRef.current) {
          handleWebSocketMessageRef.current(data)
        }
      }

      wsRef.current.onclose = () => {
        console.log('WebSocket disconnected')
        if (heartbeatRef.current) {
          clearInterval(heartbeatRef.current)
        }
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current)
        }
        reconnectTimeoutRef.current = setTimeout(() => {
          isReconnecting.current = false
          connectWebSocket()
        }, 3000)
      }

      wsRef.current.onerror = (error) => {
        console.error('WebSocket error:', error)
        isReconnecting.current = false
      }
    } catch (error) {
      console.error('Failed to create WebSocket:', error)
      isReconnecting.current = false
    }
  }, [user, pageId])

  const handleWebSocketMessage = useCallback(
    (data) => {
      switch (data.type) {
        case 'connected': {
          const activeUsers = data.data.active_users || []
          setActiveUsers(activeUsers)
          const cursors = activeUsers
            .filter((u) => u.user_id !== user?.id && u.position >= 0)
            .map((u) => ({
              user_id: u.user_id,
              position: u.position,
              color: u.color,
              nickname: u.nickname,
            }))
          setRemoteCursors(cursors)
          if (data.data.saved_position !== undefined) {
            setCurrentCursorPosition(data.data.saved_position)
          }
          isReconnecting.current = false
          break
        }

        case 'user_joined': {
          const newUser = data.data
          setActiveUsers((prev) => {
            const exists = prev.find((u) => u.user_id === newUser.user_id)
            if (exists) {
              return prev.map((u) =>
                u.user_id === newUser.user_id ? { ...u, ...newUser } : u
              )
            }
            return [...prev, newUser]
          })
          if (newUser.position !== undefined && newUser.user_id !== user?.id) {
            setRemoteCursors((prev) => {
              const filtered = prev.filter((c) => c.user_id !== newUser.user_id)
              return [
                ...filtered,
                {
                  user_id: newUser.user_id,
                  position: newUser.position,
                  color: newUser.color,
                  nickname: newUser.nickname,
                },
              ]
            })
          }
          if (newUser.user_id !== user?.id) {
            message.info(`${newUser.nickname} 加入了校对`)
          }
          break
        }

        case 'user_left': {
          const userId = data.data.user_id
          setActiveUsers((prev) => prev.filter((u) => u.user_id !== userId))
          setRemoteCursors((prev) => prev.filter((c) => c.user_id !== userId))
          break
        }

        case 'cursor_update': {
          const userId = data.data.user_id
          const position = data.data.position
          if (userId !== user?.id) {
            setRemoteCursors((prev) => {
              const filtered = prev.filter((c) => c.user_id !== userId)
              return [...filtered, data.data]
            })
          }
          setActiveUsers((prev) =>
            prev.map((u) =>
              u.user_id === userId ? { ...u, position } : u
            )
          )
          break
        }

        case 'text_update': {
          setPageData((prev) => {
            if (!prev) return prev
            const textList = Array.from(prev.current_text || '')
            if (data.data.char_index >= 0 && data.data.char_index < textList.length) {
              textList[data.data.char_index] = data.data.new_char
              return {
                ...prev,
                current_text: textList.join(''),
              }
            }
            return prev
          })
          if (data.data.user_id !== user?.id) {
            message.info(`${data.data.nickname} 修改了文字`)
          }
          break
        }

        case 'punctuation_update':
          setPageData((prev) => {
            if (!prev) return prev
            const punctuation = [...(prev.punctuation || [])]
            const existingIndex = punctuation.findIndex(
              (p) =>
                p.char_index === data.data.char_index &&
                p.position === data.data.position
            )

            if (data.data.punctuation) {
              if (existingIndex >= 0) {
                punctuation[existingIndex] = {
                  char_index: data.data.char_index,
                  position: data.data.position,
                  punctuation: data.data.punctuation,
                }
              } else {
                punctuation.push({
                  char_index: data.data.char_index,
                  position: data.data.position,
                  punctuation: data.data.punctuation,
                })
              }
            } else {
              if (existingIndex >= 0) {
                punctuation.splice(existingIndex, 1)
              }
            }

            return {
              ...prev,
              punctuation: punctuation.sort(
                (a, b) =>
                  a.char_index - b.char_index ||
                  (a.position === 'before' ? 0 : 1) -
                    (b.position === 'before' ? 0 : 1)
              ),
            }
          })
          break

        case 'proofreading_record':
          setHistoryList((prev) => [data.data, ...prev])
          break

        default:
          break
      }
    }, [user]
  )

  useEffect(() => {
    handleWebSocketMessageRef.current = handleWebSocketMessage
  }, [handleWebSocketMessage])

  const sendWebSocketMessage = useCallback(
    (type, data) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type,
            data,
          })
        )
      }
    },
    []
  )

  const handleCharClick = useCallback(
    (index) => {
      if (!pageData?.current_text) return
      setSelectedIndex(index)
      setSelectedChar(pageData.current_text[index])
      setIsEditModalVisible(true)
      setEditValue(pageData.current_text[index])
      setCurrentCursorPosition(index)

      sendWebSocketMessage('cursor_update', { position: index })
    },
    [pageData, sendWebSocketMessage]
  )

  const handlePunctuationClick = useCallback(
    (index, position) => {
      setSelectedIndex(index)
      setPunctuationPosition(position)
      setIsPunctuationModalVisible(true)
      setCurrentCursorPosition(index)

      sendWebSocketMessage('cursor_update', { position: index })
    },
    [sendWebSocketMessage]
  )

  const handleEditConfirm = async () => {
    if (!editValue || selectedIndex === null) {
      setIsEditModalVisible(false)
      return
    }

    try {
      await proofreadingApi.updateText(
        pageId,
        selectedIndex,
        editValue,
        user.id
      )

      sendWebSocketMessage('text_update', {
        char_index: selectedIndex,
        new_char: editValue,
      })

      message.success('文字修改成功')
    } catch (error) {
      console.error('Failed to update text:', error)
      message.error('文字修改失败')
    }

    setIsEditModalVisible(false)
  }

  const handlePunctuationSelect = async (punctuation) => {
    if (selectedIndex === null) {
      setIsPunctuationModalVisible(false)
      return
    }

    try {
      await proofreadingApi.updatePunctuation(
        pageId,
        selectedIndex,
        punctuation,
        punctuationPosition,
        user.id
      )

      sendWebSocketMessage('punctuation_update', {
        char_index: selectedIndex,
        punctuation: punctuation || null,
        position: punctuationPosition,
      })

      message.success(punctuation ? '句读添加成功' : '句读删除成功')
    } catch (error) {
      console.error('Failed to update punctuation:', error)
      message.error('句读修改失败')
    }

    setIsPunctuationModalVisible(false)
  }

  const fetchPageData = useCallback(async () => {
    if (!pageId) return

    setLoading(true)
    try {
      const [textResponse, confidenceResponse] = await Promise.all([
        proofreadingApi.getPageText(pageId),
        proofreadingApi.getPageConfidence(pageId).catch(() => ({ data: null }))
      ])

      setPageData(textResponse.data)
      if (confidenceResponse.data) {
        setConfidenceData(confidenceResponse.data.confidence_data || null)
      }
    } catch (error) {
      console.error('Failed to fetch page data:', error)
      message.error('获取页面数据失败')
    } finally {
      setLoading(false)
    }
  }, [pageId])

  const fetchCandidates = useCallback(async (charIndex) => {
    if (!pageId) return

    setCandidateLoading(true)
    try {
      const response = await proofreadingApi.getCharCandidates(pageId, charIndex)
      setCandidateList(response.data.candidates || [])
      setCandidateConfidence(response.data.confidence)
      setCandidateCharIndex(charIndex)
      setIsCandidateModalVisible(true)
    } catch (error) {
      console.error('Failed to fetch candidates:', error)
      message.error('获取候选字失败')
    } finally {
      setCandidateLoading(false)
    }
  }, [pageId])

  const handleLowConfidenceCharClick = useCallback(
    (charIndex) => {
      fetchCandidates(charIndex)
    },
    [fetchCandidates]
  )

  const handleCandidateSelect = useCallback(
    async (candidate) => {
      if (candidateCharIndex === null) return

      try {
        await proofreadingApi.updateText(
          pageId,
          candidateCharIndex,
          candidate,
          user.id
        )

        sendWebSocketMessage('text_update', {
          char_index: candidateCharIndex,
          new_char: candidate,
        })

        message.success(`已将字符替换为「${candidate}」`)
        setIsCandidateModalVisible(false)
      } catch (error) {
        console.error('Failed to update text:', error)
        message.error('文字修改失败')
      }
    },
    [candidateCharIndex, pageId, user, sendWebSocketMessage]
  )

  const fetchHistory = useCallback(async () => {
    if (!pageId) return

    setHistoryLoading(true)
    try {
      const response = await proofreadingApi.getHistory(pageId)
      setHistoryList(response.data)
    } catch (error) {
      console.error('Failed to fetch history:', error)
    } finally {
      setHistoryLoading(false)
    }
  }, [pageId])

  useEffect(() => {
    fetchPageData()
  }, [fetchPageData])

  useEffect(() => {
    if (user) {
      connectWebSocket()
    }

    return () => {
      if (wsRef.current) {
        try {
          wsRef.current.close()
        } catch (e) {
          console.error('Failed to close WebSocket:', e)
        }
      }
      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current)
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
      isReconnecting.current = false
    }
  }, [user, connectWebSocket])

  useEffect(() => {
    if (historyDrawerVisible) {
      fetchHistory()
    }
  }, [historyDrawerVisible, fetchHistory])

  const handleUserClick = (cursorUser) => {
    message.info(`${cursorUser.nickname} 正在校对`)
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" tip="加载中..." />
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto' }}>
      <Card
        style={{
          background: '#fff',
          border: '1px solid #d4c5a9',
          marginBottom: 24,
        }}
      >
        <Space style={{ justifyContent: 'space-between', width: '100%' }}>
          <Space>
            <Link to="/documents">
              <Button icon={<ArrowLeftOutlined />}>返回文档列表</Button>
            </Link>
            <Title level={4} style={{ margin: 0, color: '#333' }}>
              古籍校对
            </Title>
          </Space>
          <Space>
            <Tooltip title="查看校对历史">
              <Button
                icon={<HistoryOutlined />}
                onClick={() => setHistoryDrawerVisible(true)}
              >
                历史记录
              </Button>
            </Tooltip>
          </Space>
        </Space>
      </Card>

      <Card
        style={{
          background: '#fff',
          border: '1px solid #d4c5a9',
          marginBottom: 24,
        }}
      >
        <Space style={{ marginBottom: 16 }}>
          <Text strong>在线校对者：</Text>
          {activeUsers.map((u) => (
            <Tooltip
              key={u.user_id}
              title={`${u.nickname} - ${u.position >= 0 ? `位置 ${u.position}` : '未定位'}`}
            >
              <Tag
                color={u.color}
                style={{ cursor: 'pointer', padding: '4px 12px' }}
                onClick={() =>
                  handleUserClick(u)
                }
              >
                <Avatar
                  size="small"
                  style={{
                    backgroundColor: u.color,
                    marginRight: 4,
                  }}
                >
                  {u.nickname?.charAt(0) || u.username.charAt(0)}
                </Avatar>
                {u.nickname || u.username}
                {u.user_id === user?.id && ' (我)'}
              </Tag>
            </Tooltip>
          ))}
        </Space>
      </Card>

      <Card
        style={{
          background: '#fff',
          border: '1px solid #d4c5a9',
        }}
      >
        <div style={{ marginBottom: 16 }}>
          <Alert
            message="操作提示"
            description={
              <Space>
                <span>点击文字可修改错字，点击句读符号可修改或删除句读</span>
                {confidenceData && (
                  <Tag color="red">
                    低置信度字符: {confidenceData.low_confidence_indices?.length || 0} 个
                  </Tag>
                )}
                <Button
                  size="small"
                  type={showConfidenceOverlay ? 'primary' : 'default'}
                  onClick={() => setShowConfidenceOverlay(!showConfidenceOverlay)}
                >
                  {showConfidenceOverlay ? '隐藏热力图' : '显示热力图'}
                </Button>
              </Space>
            }
            type="info"
            showIcon
          />
        </div>

        {confidenceData && (
          <div
            style={{
              marginBottom: 16,
              padding: '12px 16px',
              background: '#fff7e6',
              border: '1px solid #ffd591',
              borderRadius: 8,
            }}
          >
            <Space>
              <Text strong>OCR置信度统计：</Text>
              <Tag color="green">
                平均置信度: {Math.round(confidenceData.average_confidence || 0)}%
              </Tag>
              <Tag color="red">
                低置信度字符: {confidenceData.low_confidence_indices?.length || 0}
              </Tag>
              <Tag color="orange">
                中等置信度字符:{' '}
                {(confidenceData.char_confidences || []).filter(
                  (c) => c.confidence >= 60 && c.confidence < 80
                ).length}
              </Tag>
              <Tag color="green">
                高置信度字符:{' '}
                {(confidenceData.char_confidences || []).filter(
                  (c) => c.confidence >= 80
                ).length}
              </Tag>
            </Space>
          </div>
        )}

        <VerticalTextEditor
          text={pageData?.current_text}
          punctuation={pageData?.punctuation}
          confidenceData={confidenceData}
          onCharClick={handleCharClick}
          onPunctuationClick={handlePunctuationClick}
          onLowConfidenceCharClick={handleLowConfidenceCharClick}
          remoteCursors={remoteCursors}
          currentUserId={user?.id}
          currentUserColor={user?.color}
          selectedIndex={selectedIndex}
          showConfidenceOverlay={showConfidenceOverlay}
        />

        <div style={{ marginTop: 24, padding: 16, background: '#f9f6f0', borderRadius: 8 }}>
          <Text strong>原文对照：</Text>
          <div
            style={{
              marginTop: 8,
              fontSize: 14,
              color: '#666',
              fontFamily: "'KaiTi', 'STKaiti', serif",
              lineHeight: 2,
            }}
          >
            {pageData?.original_text || '暂无原文'}
          </div>
        </div>
      </Card>

      <Modal
        title="修改文字"
        open={isEditModalVisible}
        onOk={handleEditConfirm}
        onCancel={() => setIsEditModalVisible(false)}
        okText="保存"
        cancelText="取消"
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Text>当前字符：</Text>
          <Text
            style={{
              fontSize: 32,
              fontFamily: "'KaiTi', 'STKaiti', serif",
              textAlign: 'center',
              padding: 16,
              background: '#f5f0e8',
              borderRadius: 8,
            }}
          >
            {selectedChar}
          </Text>
          <Text>修改为：</Text>
          <Input
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            maxLength={1}
            style={{
              fontSize: 24,
              textAlign: 'center',
              fontFamily: "'KaiTi', 'STKaiti', serif",
            }}
            placeholder="请输入正确的字符"
          />
        </Space>
      </Modal>

      <Modal
        title="添加/修改句读"
        open={isPunctuationModalVisible}
        onCancel={() => setIsPunctuationModalVisible(false)}
        footer={null}
        width={400}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {PUNCTUATION_OPTIONS.map((option) => (
            <Button
              key={option.label}
              size="large"
              onClick={() => handlePunctuationSelect(option.value)}
              style={{
                fontSize: 20,
                fontFamily: "'KaiTi', 'STKaiti', serif",
                height: 50,
              }}
            >
              {option.value || option.label}
            </Button>
          ))}
        </div>
      </Modal>

      <Modal
        title="推荐候选字"
        open={isCandidateModalVisible}
        onCancel={() => setIsCandidateModalVisible(false)}
        footer={null}
        width={450}
      >
        <Spin spinning={candidateLoading}>
          {candidateCharIndex !== null && (
            <div>
              <div style={{ marginBottom: 16, textAlign: 'center' }}>
                <Text type="secondary">当前字符（位置 {candidateCharIndex}）：</Text>
                <div
                  style={{
                    fontSize: 48,
                    fontFamily: "'KaiTi', 'STKaiti', serif",
                    marginTop: 8,
                    color: candidateConfidence !== null && candidateConfidence < 60 ? '#f5222d' : '#333',
                  }}
                >
                  {pageData?.current_text?.[candidateCharIndex]}
                </div>
                {candidateConfidence !== null && (
                  <Tag
                    color={candidateConfidence < 60 ? 'red' : candidateConfidence < 80 ? 'orange' : 'green'}
                    style={{ marginTop: 8 }}
                  >
                    置信度: {candidateConfidence}%
                  </Tag>
                )}
              </div>

              <Divider>推荐候选字</Divider>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
                {candidateList.map((candidate, index) => (
                  <Button
                    key={index}
                    size="large"
                    onClick={() => handleCandidateSelect(candidate)}
                    style={{
                      fontSize: 28,
                      fontFamily: "'KaiTi', 'STKaiti', serif",
                      height: 60,
                      borderColor: index === 0 ? '#52c41a' : undefined,
                      boxShadow: index === 0 ? '0 2px 8px rgba(82, 196, 26, 0.35)' : undefined,
                    }}
                  >
                    {candidate}
                  </Button>
                ))}
              </div>

              {candidateList.length > 0 && (
                <Alert
                  message="提示"
                  description="点击候选字可直接替换当前字符，绿色边框为系统推荐的最优候选字"
                  type="info"
                  showIcon
                  style={{ marginTop: 16 }}
                />
              )}

              <div style={{ marginTop: 16, textAlign: 'center' }}>
                <Button onClick={() => setIsCandidateModalVisible(false)}>
                  取消
                </Button>
                <Button
                  type="primary"
                  style={{ marginLeft: 8 }}
                  onClick={() => {
                    setSelectedIndex(candidateCharIndex)
                    setSelectedChar(pageData?.current_text?.[candidateCharIndex] || '')
                    setEditValue(pageData?.current_text?.[candidateCharIndex] || '')
                    setIsCandidateModalVisible(false)
                    setIsEditModalVisible(true)
                  }}
                >
                  手动输入
                </Button>
              </div>
            </div>
          )}
        </Spin>
      </Modal>

      <Drawer
        title="校对历史记录"
        placement="right"
        width={500}
        open={historyDrawerVisible}
        onClose={() => setHistoryDrawerVisible(false)}
      >
        <Spin spinning={historyLoading}>
          <List
            dataSource={historyList}
            renderItem={(item) => (
              <List.Item key={item.id}>
                <List.Item.Meta
                  title={
                    <Space>
                      <Tag color={item.action === 'char_replace' ? 'blue' : 'green'}>
                        {item.action === 'char_replace' ? '文字修改' : '句读修改'}
                      </Tag>
                      <Text type="secondary">
                        {dayjs(item.timestamp).format('YYYY-MM-DD HH:mm:ss')}
                      </Text>
                    </Space>
                  }
                  description={
                    item.action === 'char_replace' ? (
                      <div>
                        <Text>位置：{item.char_index}</Text>
                        <br />
                        <Text delete type="secondary">
                          {item.old_text}
                        </Text>
                        <Text> → </Text>
                        <Text strong>{item.new_text}</Text>
                      </div>
                    ) : (
                      <div>
                        <Text>位置：{item.char_index}</Text>
                        <br />
                        <Text>
                          {item.punctuation_data?.position === 'before'
                            ? '字符前'
                            : '字符后'}
                          ：{item.punctuation_data?.punctuation || '（删除）'}
                        </Text>
                      </div>
                    )
                  }
                />
              </List.Item>
            )}
          />
        </Spin>
      </Drawer>
    </div>
  )
}

export default ProofreadingPage
