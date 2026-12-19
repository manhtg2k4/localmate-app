import { useState, useEffect, useCallback } from 'react';
import { Layout as AntLayout, Menu, Button, Typography, Avatar, Space, Badge, Dropdown, Input, Tag, Modal, Descriptions } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  DashboardOutlined, UserOutlined, CalendarOutlined,
  EnvironmentOutlined, BarChartOutlined,
  CheckCircleOutlined, LogoutOutlined, BellOutlined,
  CompassFilled, SearchOutlined, MenuUnfoldOutlined,
  MenuFoldOutlined, SettingOutlined, UserSwitchOutlined
} from '@ant-design/icons';
import api from '../services/api';

const { Sider, Content, Header } = AntLayout;
const { Title, Text } = Typography;

function getStoredUser(): Record<string, any> {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}') || {};
  } catch {
    return {};
  }
}

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [headerSearch, setHeaderSearch] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const user = getStoredUser();

  const fetchPendingCount = useCallback(async () => {
    try {
      const res = await api.get('/admin/guides/pending?limit=1');
      setPendingCount(res.data.pagination?.total ?? res.data.data?.length ?? 0);
    } catch {
      // ignore background badge fetch failures
    }
  }, []);

  useEffect(() => {
    fetchPendingCount();
  }, [location.pathname, fetchPendingCount]);

  useEffect(() => {
    const handlePendingUpdated = () => {
      fetchPendingCount();
    };
    window.addEventListener('localmate:pending-updated', handlePendingUpdated);
    return () => window.removeEventListener('localmate:pending-updated', handlePendingUpdated);
  }, [fetchPendingCount]);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const handleGlobalSearch = (value: string) => {
    const term = value.trim();
    if (!term) return;
    if (location.pathname === '/locations') {
      navigate(`/locations?search=${encodeURIComponent(term)}`);
    } else if (location.pathname === '/guides') {
      navigate(`/guides?search=${encodeURIComponent(term)}`);
    } else {
      navigate(`/users?search=${encodeURIComponent(term)}`);
    }
  };

  const menuItems = [
    { key: '/', icon: <DashboardOutlined style={{ fontSize: 18 }} />, label: 'Tổng quan' },
    {
      key: '/guides',
      icon: (
        <Badge count={pendingCount} overflowCount={99} size="small" offset={[0, 0]}>
          <CheckCircleOutlined style={{ fontSize: 18, color: pendingCount > 0 ? '#f59e0b' : undefined }} />
        </Badge>
      ),
      // Small count anchored on the icon corner: the old [10, 0] offset pushed it over the label.
      label: 'Duyệt hướng dẫn viên'
    },
    { key: '/users', icon: <UserOutlined style={{ fontSize: 18 }} />, label: 'Người dùng' },
    { key: '/bookings', icon: <CalendarOutlined style={{ fontSize: 18 }} />, label: 'Quản lý đặt tour' },
    { key: '/locations', icon: <EnvironmentOutlined style={{ fontSize: 18 }} />, label: 'Địa điểm du lịch' },
    { key: '/reports', icon: <BarChartOutlined style={{ fontSize: 18 }} />, label: 'Báo cáo tài chính' },
  ];

  const currentLabel = menuItems.find(m => m.key === location.pathname)?.label || 'Tổng quan';

  const userMenu = {
    items: [
      {
        key: 'profile',
        label: (
          <div style={{ padding: '4px 8px' }}>
            <Text strong style={{ display: 'block' }}>{user.fullName || 'Quản trị viên'}</Text>
            <Text type="secondary" style={{ fontSize: 12 }}>{user.email || 'admin@localmate.com'}</Text>
          </div>
        ),
      },
      { type: 'divider' as const },
      {
        key: 'guides',
        icon: <UserSwitchOutlined />,
        label: 'Hồ sơ chờ duyệt',
        onClick: () => navigate('/guides')
      },
      {
        key: 'settings',
        icon: <SettingOutlined />,
        label: 'Cài đặt hệ thống',
        onClick: () => setSettingsOpen(true)
      },
      { type: 'divider' as const },
      {
        key: 'logout',
        icon: <LogoutOutlined style={{ color: '#ef4444' }} />,
        label: <Text type="danger">Đăng xuất</Text>,
        onClick: handleLogout
      }
    ]
  };

  return (
    <AntLayout style={{ minHeight: '100vh', background: '#f8fafc' }}>
      {/* Sidebar */}
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        trigger={null}
        width={250}
        style={{
          background: '#0f172a',
          boxShadow: '4px 0 24px rgba(15, 23, 42, 0.08)',
          zIndex: 20
        }}
      >
        <div style={{
          padding: collapsed ? '20px 12px' : '20px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
        }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)',
            flexShrink: 0
          }}>
            <CompassFilled style={{ fontSize: 22, color: '#fff' }} />
          </div>

          {!collapsed && (
            <div>
              <Title level={4} style={{ color: '#fff', margin: 0, fontSize: 18, fontWeight: 700 }}>
                LocalMate
              </Title>
              <Tag color="indigo" style={{ margin: 0, fontSize: 10, borderRadius: 4, padding: '0 6px' }}>
                ADMIN v1.0
              </Tag>
            </div>
          )}
        </div>

        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ marginTop: 16 }}
        />
      </Sider>

      <AntLayout style={{ background: '#f8fafc' }}>
        {/* Top Header */}
        <Header style={{
          background: 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          padding: '0 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #e2e8f0',
          position: 'sticky',
          top: 0,
          zIndex: 10,
          height: 64
        }}>
          <Space size="middle">
            <Button
              type="text"
              aria-label={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              style={{ fontSize: 16 }}
            />
            <Text strong style={{ fontSize: 18, color: '#0f172a' }}>
              {currentLabel}
            </Text>
          </Space>

          <Space size="large">
            <Input
              placeholder="Tìm kiếm HDV, tour, người dùng..."
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              onPressEnter={(e) => handleGlobalSearch((e.target as HTMLInputElement).value)}
              allowClear
              style={{
                width: 250,
                borderRadius: 20,
                background: '#f1f5f9',
                border: '1px solid transparent'
              }}
            />

            <Badge count={pendingCount} dot={pendingCount > 0}>
              <Button
                type="text"
                shape="circle"
                aria-label="Hồ sơ chờ duyệt"
                icon={<BellOutlined style={{ fontSize: 18 }} />}
                onClick={() => navigate('/guides')}
              />
            </Badge>

            <Dropdown menu={userMenu} trigger={['click', 'hover']} placement="bottomRight" arrow={{ pointAtCenter: true }}>
              <Space style={{ cursor: 'pointer' }}>
                <Avatar style={{
                  background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                  fontWeight: 600
                }}>
                  {user?.fullName?.[0] || 'A'}
                </Avatar>
                <div className="header-user-info" style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.3 }}>
                  <Text strong style={{ fontSize: 14, color: '#0f172a', display: 'block', lineHeight: 1.2 }}>
                    {user?.fullName || 'Quản trị viên'}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 11, lineHeight: 1.3 }}>Quản trị viên cấp cao</Text>
                </div>
              </Space>
            </Dropdown>
          </Space>
        </Header>

        {/* Content Area */}
        <Content style={{ minHeight: 'calc(100vh - 64px)', padding: '24px 28px' }}>
          <Outlet />
        </Content>
      </AntLayout>

      <Modal
        title="Cài đặt & Thông tin Hệ thống"
        open={settingsOpen}
        onCancel={() => setSettingsOpen(false)}
        footer={[
          <Button key="close" type="primary" onClick={() => setSettingsOpen(false)}>
            Đóng
          </Button>
        ]}
      >
        <Descriptions bordered column={1} size="small" style={{ marginTop: 12 }}>
          <Descriptions.Item label="Phiên bản Admin">LocalMate Admin v1.0</Descriptions.Item>
          <Descriptions.Item label="Tài khoản đang đăng nhập">{user?.email || 'admin@localmate.com'}</Descriptions.Item>
          <Descriptions.Item label="Địa chỉ máy chủ API">{import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'}</Descriptions.Item>
          <Descriptions.Item label="Hồ sơ HDV chờ duyệt">{pendingCount} hồ sơ</Descriptions.Item>
        </Descriptions>
      </Modal>
    </AntLayout>
  );
}
