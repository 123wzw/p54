import React, { useState } from 'react'
import { Button, Modal, Input, Space, Dropdown, Avatar } from 'antd'
import { UserOutlined, LogoutOutlined, EditOutlined } from '@ant-design/icons'
import { useUser } from '../contexts/UserContext.jsx'

function UserLogin() {
  const { user, login, logout, updateUser, colors } = useUser()
  const [isModalVisible, setIsModalVisible] = useState(false)
  const [isEditVisible, setIsEditVisible] = useState(false)
  const [username, setUsername] = useState('')
  const [nickname, setNickname] = useState('')
  const [editNickname, setEditNickname] = useState('')
  const [selectedColor, setSelectedColor] = useState('')

  const showLoginModal = () => {
    setIsModalVisible(true)
  }

  const handleLogin = async () => {
    if (!username.trim()) return
    await login(username.trim(), nickname.trim())
    setIsModalVisible(false)
    setUsername('')
    setNickname('')
  }

  const showEditModal = () => {
    setEditNickname(user?.nickname || '')
    setSelectedColor(user?.color || colors[0])
    setIsEditVisible(true)
  }

  const handleEdit = () => {
    updateUser({
      nickname: editNickname.trim() || user.username,
      color: selectedColor,
    })
    setIsEditVisible(false)
  }

  const userMenu = {
    items: [
      {
        key: 'edit',
        icon: <EditOutlined />,
        label: '修改信息',
      },
      {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: '退出登录',
      },
    ],
    onClick: ({ key }) => {
      if (key === 'edit') showEditModal()
      if (key === 'logout') logout()
    },
  }

  if (user) {
    return (
      <Dropdown menu={userMenu} placement="bottomRight">
        <Space style={{ cursor: 'pointer', color: '#e8dcc0' }}>
          <Avatar
            style={{
              backgroundColor: user.color,
              verticalAlign: 'middle',
            }}
          >
            {user.nickname?.charAt(0) || user.username.charAt(0)}
          </Avatar>
          <span>{user.nickname || user.username}</span>
        </Space>
      </Dropdown>
    )
  }

  return (
    <>
      <Button type="primary" icon={<UserOutlined />} onClick={showLoginModal}>
        登录
      </Button>
      <Modal
        title="用户登录"
        open={isModalVisible}
        onOk={handleLogin}
        onCancel={() => setIsModalVisible(false)}
        okText="登录"
        cancelText="取消"
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Input
            placeholder="用户名"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            prefix={<UserOutlined />}
          />
          <Input
            placeholder="昵称（可选）"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
          />
        </Space>
      </Modal>
      <Modal
        title="修改用户信息"
        open={isEditVisible}
        onOk={handleEdit}
        onCancel={() => setIsEditVisible(false)}
        okText="保存"
        cancelText="取消"
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <div style={{ marginBottom: 16 }}>
            <div style={{ marginBottom: 8 }}>昵称</div>
            <Input
              placeholder="昵称"
              value={editNickname}
              onChange={(e) => setEditNickname(e.target.value)}
            />
          </div>
          <div>
            <div style={{ marginBottom: 8 }}>光标颜色</div>
            <Space wrap>
              {colors.map((color) => (
                <div
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  style={{
                    width: 32,
                    height: 32,
                    backgroundColor: color,
                    borderRadius: '50%',
                    cursor: 'pointer',
                    border: selectedColor === color ? '3px solid #333' : '2px solid transparent',
                    transition: 'all 0.2s',
                  }}
                />
              ))}
            </Space>
          </div>
        </Space>
      </Modal>
    </>
  )
}

export default UserLogin
