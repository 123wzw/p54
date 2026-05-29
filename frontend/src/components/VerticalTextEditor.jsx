import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Popover, Button, Space, Tag, Tooltip } from 'antd'
import { BulbOutlined, InfoCircleOutlined } from '@ant-design/icons'

const COLUMN_HEIGHT = 400
const CHAR_SIZE = 32
const CHAR_GAP = 4
const COLUMN_GAP = 40

const LOW_CONFIDENCE_THRESHOLD = 60
const MEDIUM_CONFIDENCE_THRESHOLD = 80

function getConfidenceColor(confidence) {
  if (confidence < LOW_CONFIDENCE_THRESHOLD) {
    return 'rgba(245, 34, 45, 0.3)'
  } else if (confidence < MEDIUM_CONFIDENCE_THRESHOLD) {
    return 'rgba(250, 173, 20, 0.25)'
  }
  return 'rgba(82, 196, 26, 0.1)'
}

function getConfidenceBorderColor(confidence) {
  if (confidence < LOW_CONFIDENCE_THRESHOLD) {
    return '#f5222d'
  } else if (confidence < MEDIUM_CONFIDENCE_THRESHOLD) {
    return '#faad14'
  }
  return 'transparent'
}

function VerticalTextEditor({
  text,
  punctuation = [],
  confidenceData = null,
  onCharClick,
  onPunctuationClick,
  onLowConfidenceCharClick,
  remoteCursors = [],
  currentUserId,
  currentUserColor,
  selectedIndex,
  showConfidenceOverlay = true,
}) {
  const containerRef = useRef(null)
  const [columns, setColumns] = useState([])
  const [hoveredIndex, setHoveredIndex] = useState(null)

  const charConfidences = confidenceData?.char_confidences || []
  const confidenceMap = {}
  charConfidences.forEach((c) => {
    confidenceMap[c.char_index] = c.confidence
  })

  const lowConfidenceIndices = confidenceData?.low_confidence_indices || []

  useEffect(() => {
    if (!text) {
      setColumns([])
      return
    }

    const charsPerColumn = Math.floor(COLUMN_HEIGHT / (CHAR_SIZE + CHAR_GAP))
    const columnCount = Math.ceil(text.length / charsPerColumn)
    const newColumns = []

    for (let col = 0; col < columnCount; col++) {
      const columnChars = []
      for (let row = 0; row < charsPerColumn; row++) {
        const index = col * charsPerColumn + row
        if (index < text.length) {
          columnChars.push({
            char: text[index],
            index,
          })
        }
      }
      if (columnChars.length > 0) {
        newColumns.push(columnChars)
      }
    }

    setColumns(newColumns)
  }, [text])

  const getPunctuation = useCallback(
    (charIndex, position) => {
      const p = punctuation.find(
        (p) => p.char_index === charIndex && p.position === position
      )
      return p?.punctuation || null
    },
    [punctuation]
  )

  const getRemoteCursor = useCallback(
    (charIndex) => {
      return remoteCursors.find((c) => c.position === charIndex)
    },
    [remoteCursors]
  )

  const getConfidence = useCallback(
    (charIndex) => {
      return confidenceMap[charIndex]
    },
    [confidenceMap]
  )

  const isLowConfidence = useCallback(
    (charIndex) => {
      return lowConfidenceIndices.includes(charIndex)
    },
    [lowConfidenceIndices]
  )

  const renderConfidenceOverlay = (charIndex) => {
    if (!showConfidenceOverlay) return null

    const confidence = getConfidence(charIndex)
    if (confidence === undefined) return null

    const bgColor = getConfidenceColor(confidence)
    const borderColor = getConfidenceBorderColor(confidence)

    return (
      <div
        style={{
          position: 'absolute',
          top: 2,
          left: 2,
          right: 2,
          bottom: 2,
          backgroundColor: bgColor,
          borderRadius: 4,
          border: isLowConfidence(charIndex) ? `2px solid ${borderColor}` : 'none',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />
    )
  }

  const renderCandidatePopover = (charIndex, char) => {
    if (!isLowConfidence(charIndex)) return null

    const confidence = getConfidence(charIndex)

    const content = (
      <div style={{ maxWidth: 200 }}>
        <div style={{ marginBottom: 8 }}>
          <Space>
            <Tag color="red">低置信度</Tag>
            <span style={{ color: '#999' }}>
              {confidence !== undefined ? `${confidence}%` : '未知'}
            </span>
          </Space>
        </div>
        <div style={{ marginBottom: 8, color: '#666' }}>
          推荐候选字：
        </div>
        <Button
          type="primary"
          icon={<BulbOutlined />}
          size="small"
          onClick={(e) => {
            e.stopPropagation()
            onLowConfidenceCharClick && onLowConfidenceCharClick(charIndex)
          }}
        >
          查看候选字
        </Button>
      </div>
    )

    return (
      <Popover
        content={content}
        title={null}
        trigger="click"
        placement="top"
      >
        <div
          style={{
            position: 'absolute',
            top: -4,
            right: -4,
            width: 12,
            height: 12,
            backgroundColor: '#f5222d',
            borderRadius: '50%',
            cursor: 'pointer',
            zIndex: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <InfoCircleOutlined style={{ fontSize: 8, color: '#fff' }} />
        </div>
      </Popover>
    )
  }

  if (!text) {
    return (
      <div
        style={{
          textAlign: 'center',
          padding: 40,
          color: '#999',
        }}
      >
        暂无识别文字
      </div>
    )
  }

  return (
    <div style={{ position: 'relative' }}>
      {confidenceData && showConfidenceOverlay && (
        <div
          style={{
            position: 'absolute',
            top: -40,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            gap: 16,
            fontSize: 12,
            zIndex: 100,
          }}
        >
          <Space>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div
                style={{
                  width: 16,
                  height: 16,
                  backgroundColor: 'rgba(245, 34, 45, 0.3)',
                  border: '2px solid #f5222d',
                  borderRadius: 4,
                }}
              />
              低置信度
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div
                style={{
                  width: 16,
                  height: 16,
                  backgroundColor: 'rgba(250, 173, 20, 0.25)',
                  borderRadius: 4,
                }}
              />
              中等置信度
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div
                style={{
                  width: 16,
                  height: 16,
                  backgroundColor: 'rgba(82, 196, 26, 0.1)',
                  borderRadius: 4,
                }}
              />
              高置信度
            </span>
          </Space>
        </div>
      )}

      <div
        ref={containerRef}
        style={{
          display: 'flex',
          flexDirection: 'row-reverse',
          gap: COLUMN_GAP,
          padding: 20,
          overflowX: 'auto',
          minHeight: COLUMN_HEIGHT + 40,
          background: 'linear-gradient(to bottom, #faf5eb 0%, #f0e8d8 100%)',
          borderRadius: 8,
          border: '1px solid #d4c5a9',
        }}
      >
        {columns.map((column, colIndex) => (
          <div
            key={colIndex}
            style={{
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
            }}
          >
            {column.map(({ char, index }) => {
              const remoteCursor = getRemoteCursor(index)
              const beforePunct = getPunctuation(index, 'before')
              const afterPunct = getPunctuation(index, 'after')

              return (
                <div
                  key={index}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: CHAR_SIZE,
                    height: CHAR_SIZE + CHAR_GAP,
                    marginBottom: CHAR_GAP,
                  }}
                >
                  {renderConfidenceOverlay(index)}
                  {renderCandidatePopover(index, char)}

                  {beforePunct && (
                    <span
                      onClick={() => onPunctuationClick && onPunctuationClick(index, 'before')}
                      style={{
                        position: 'absolute',
                        top: -8,
                        right: -12,
                        fontSize: 18,
                        color: '#c41e3a',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        zIndex: 5,
                      }}
                    >
                      {beforePunct}
                    </span>
                  )}

                  {remoteCursor && remoteCursor.user_id !== currentUserId && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: 3,
                        backgroundColor: remoteCursor.color,
                        borderRadius: 2,
                        zIndex: 10,
                      }}
                    />
                  )}

                  {selectedIndex === index && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        border: `2px solid ${currentUserColor || '#1890ff'}`,
                        borderRadius: 4,
                        zIndex: 6,
                      }}
                    />
                  )}

                  <Tooltip
                    title={
                      showConfidenceOverlay && getConfidence(index) !== undefined
                        ? `置信度: ${getConfidence(index)}%`
                        : null
                    }
                  >
                    <span
                      onClick={() => {
                        if (isLowConfidence(index) && onLowConfidenceCharClick) {
                          onLowConfidenceCharClick(index)
                        } else {
                          onCharClick && onCharClick(index)
                        }
                      }}
                      onMouseEnter={() => setHoveredIndex(index)}
                      onMouseLeave={() => setHoveredIndex(null)}
                      style={{
                        fontSize: CHAR_SIZE - 4,
                        fontFamily: "'KaiTi', 'STKaiti', 'SimSun', serif",
                        color: '#333',
                        cursor: 'pointer',
                        userSelect: 'none',
                        transition: 'all 0.2s',
                        backgroundColor:
                          hoveredIndex === index
                            ? 'rgba(139, 115, 85, 0.15)'
                            : 'transparent',
                        borderRadius: 4,
                        padding: '2px 4px',
                        position: 'relative',
                        zIndex: 3,
                      }}
                    >
                      {char}
                    </span>
                  </Tooltip>

                  {afterPunct && (
                    <span
                      onClick={() => onPunctuationClick && onPunctuationClick(index, 'after')}
                      style={{
                        position: 'absolute',
                        bottom: -8,
                        right: -12,
                        fontSize: 18,
                        color: '#c41e3a',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        zIndex: 5,
                      }}
                    >
                      {afterPunct}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

export default VerticalTextEditor
