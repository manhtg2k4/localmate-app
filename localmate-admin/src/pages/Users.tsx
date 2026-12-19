import { useState, useEffect, useCallback } from 'react';
import { Table, Button, Tag, Input, Space, Typography, Select, Card, Avatar, Row, Col, Tooltip, App } from 'antd';
import { StopOutlined, SearchOutlined, CheckCircleOutlined, UserOutlined, TeamOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';

const { Title, Text } = Typography;

function getCurrentAdmin(): Record<string, any> {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}') || {};
  } catch {
    return {};
  }
}

export default function Users() {
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [role, setRole] = useState('');
  const [pagination, setPagination] = useState({ page: 1, total: 0 });
  const { message, modal } = App.useApp();

  const currentAdmin = getCurrentAdmin();

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users', { params: { search, role, page: pagination.page, limit: 10 } });
      setUsers(res.data.data || []);
      setPagination(prev => ({ ...prev, total: res.data.pagination?.total || 0 }));
    } catch {
      message.error('Không thể tải danh sách người dùng');
    } finally {
      setLoading(false);
    }
  }, [search, role, pagination.page, message]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null && q !== search) {
      setSearch(q);
      setPagination(prev => ({ ...prev, page: 1 }));
    }
  }, [searchParams, search]);

  const handleBlock = (userId: string, name: string) => {
    modal.confirm({
      title: `Khóa tài khoản "${name}"?`,
      content: 'Người dùng này sẽ không thể đăng nhập hoặc sử dụng dịch vụ của LocalMate.',
      okText: 'Xác nhận khóa',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await api.put(`/admin/users/${userId}/block`);
          message.success(`Đã khóa tài khoản "${name}" thành công`);
          loadUsers();
        } catch {
          message.error('Khóa tài khoản thất bại');
        }
      }
    });
  };

  const handleUnblock = async (userId: string, name: string) => {
    try {
      await api.put(`/admin/users/${userId}/unblock`);
      message.success(`Đã mở khóa tài khoản "${name}" thành công`);
      loadUsers();
    } catch {
      message.error('Mở khóa tài khoản thất bại');
    }
  };

  const columns = [
    {
      title: 'Người dùng',
      key: 'name',
      width: 240,
      render: (_: any, r: any) => (
        <Space size="middle" style={{ whiteSpace: 'nowrap' }}>
          <Avatar src={r.avatarUrl} style={{ background: r.role === 'ADMIN' ? '#8b5cf6' : r.role === 'GUIDE' ? '#10b981' : '#3b82f6', fontWeight: 600, flexShrink: 0 }}>
            {r.fullName?.[0] || 'U'}
          </Avatar>
          <div>
            <Text strong style={{ display: 'block', fontSize: 14, whiteSpace: 'nowrap' }}>{r.fullName || 'Người dùng'}</Text>
            <Text type="secondary" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{r.email}</Text>
          </div>
        </Space>
      )
    },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      width: 150,
      render: (r: string) => {
        const config: Record<string, { color: string; icon: any; label: string }> = {
          TOURIST: { color: 'blue', icon: <UserOutlined />, label: 'Khách du lịch' },
          GUIDE: { color: 'green', icon: <TeamOutlined />, label: 'Hướng dẫn viên' },
          ADMIN: { color: 'purple', icon: <SafetyCertificateOutlined />, label: 'Quản trị viên' }
        };
        const cfg = config[r] || { color: 'default', icon: null, label: r };
        return <Tag color={cfg.color} icon={cfg.icon} style={{ whiteSpace: 'nowrap' }}>{cfg.label}</Tag>;
      }
    },
    {
      title: 'Quốc tịch',
      dataIndex: 'nationality',
      key: 'nationality',
      width: 130,
      render: (n: string) => <span style={{ whiteSpace: 'nowrap' }}>{n || 'Chưa cập nhật'}</span>
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isBlocked',
      key: 'status',
      width: 140,
      render: (blocked: boolean) => (
        <Tag color={blocked ? 'red' : 'green'} icon={blocked ? <StopOutlined /> : <CheckCircleOutlined />} style={{ whiteSpace: 'nowrap' }}>
          {blocked ? 'ĐÃ KHÓA' : 'HOẠT ĐỘNG'}
        </Tag>
      )
    },
    {
      title: 'Ngày tham gia',
      dataIndex: 'createdAt',
      key: 'date',
      width: 140,
      render: (d: string) => <span style={{ whiteSpace: 'nowrap' }}>{new Date(d).toLocaleDateString('vi-VN')}</span>
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 120,
      render: (_: any, record: any) => {
        const isSelfAdmin = record._id === currentAdmin?._id || record.email === currentAdmin?.email || record.role === 'ADMIN';
        return record.isBlocked ? (
          <Button
            type="primary"
            size="small"
            onClick={() => handleUnblock(record._id, record.fullName)}
            style={{ borderRadius: 6, background: '#10b981', whiteSpace: 'nowrap' }}
          >
            Mở khóa
          </Button>
        ) : (
          <Tooltip title={isSelfAdmin ? 'Không thể khóa tài khoản Quản trị viên' : undefined}>
            <Button
              danger
              size="small"
              icon={<StopOutlined />}
              disabled={isSelfAdmin}
              onClick={() => handleBlock(record._id, record.fullName)}
              style={{ borderRadius: 6, whiteSpace: 'nowrap' }}
            >
              Khóa
            </Button>
          </Tooltip>
        );
      }
    }
  ];

  return (
    <div className="animate-fade-in">
      <Card style={{ marginBottom: 24, borderRadius: 16 }}>
        <Row justify="space-between" align="middle" gutter={[16, 16]}>
          <Col xs={24} md={14}>
            <Title level={3} style={{ margin: '0 0 4px 0', fontWeight: 700 }}>
              Danh bạ người dùng ({pagination.total})
            </Title>
            <Text type="secondary">
              Quản lý tài khoản, phân quyền và kiểm soát truy cập Khách du lịch, HDV và Quản trị viên.
            </Text>
          </Col>
          <Col xs={24} md={10} style={{ textAlign: 'right' }}>
            <Space size="middle" wrap>
              <Input
                placeholder="Tìm tên hoặc email..."
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setPagination(prev => ({ ...prev, page: 1 }));
                }}
                allowClear
                style={{ width: 220, borderRadius: 8 }}
                prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              />
              <Select
                value={role || 'ALL'}
                onChange={v => {
                  setRole(v === 'ALL' ? '' : v);
                  setPagination(prev => ({ ...prev, page: 1 }));
                }}
                style={{ width: 160 }}
                options={[
                  { value: 'ALL', label: 'Tất cả vai trò' },
                  { value: 'TOURIST', label: 'Khách du lịch' },
                  { value: 'GUIDE', label: 'Hướng dẫn viên' },
                  { value: 'ADMIN', label: 'Quản trị viên' }
                ]}
              />
            </Space>
          </Col>
        </Row>
      </Card>

      <Card style={{ borderRadius: 16 }}>
        <Table
          columns={columns}
          dataSource={users}
          rowKey="_id"
          loading={loading}
          pagination={{
            current: pagination.page,
            total: pagination.total,
            pageSize: 10,
            onChange: page => setPagination(prev => ({ ...prev, page }))
          }}
          scroll={{ x: 800 }}
        />
      </Card>
    </div>
  );
}
