import { useState, useEffect, useCallback } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, Typography, Button, Space, Avatar, Modal, App } from 'antd';
import {
  UserOutlined, TeamOutlined, CalendarOutlined,
  DollarOutlined, ClockCircleOutlined,
  ArrowRightOutlined, SyncOutlined, CheckCircleFilled,
  CompassOutlined, EyeOutlined
} from '@ant-design/icons';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { formatVND, formatVNDShort, formatMonthShort } from '../utils/currency';

const { Title, Text, Paragraph } = Typography;

const STATUS_CONFIG: Record<string, { color: string; label: string }> = {
  PENDING: { color: 'gold', label: 'Chờ duyệt' },
  CONFIRMED: { color: 'green', label: 'Đã xác nhận' },
  ACTIVE: { color: 'purple', label: 'Đang diễn ra' },
  COMPLETED: { color: 'blue', label: 'Hoàn thành' },
  CANCELLED: { color: 'red', label: 'Đã hủy' },
  REJECTED: { color: 'volcano', label: 'Bị từ chối' },
};

export default function Dashboard() {
  const [stats, setStats] = useState<any>({});
  const [recentBookings, setRecentBookings] = useState<any[]>([]);
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const navigate = useNavigate();
  const { message } = App.useApp();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, bookingsRes, reportsRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/bookings?limit=6'),
        api.get('/admin/reports')
      ]);
      setStats(dashRes.data.data || {});
      setRecentBookings(bookingsRes.data.data || []);
      setRevenueData(reportsRes.data.data?.monthlyData || []);
    } catch {
      message.error('Không thể tải dữ liệu bảng điều khiển');
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const bookingColumns = [
    {
      title: 'Khách du lịch',
      key: 'tourist',
      width: 220,
      render: (_: any, r: any) => (
        <Space style={{ whiteSpace: 'nowrap' }}>
          <Avatar style={{ backgroundColor: '#6366F1', flexShrink: 0 }}>
            {r.touristId?.fullName?.[0] || 'T'}
          </Avatar>
          <div>
            <Text strong style={{ display: 'block', fontSize: 13, whiteSpace: 'nowrap' }}>{r.touristId?.fullName || 'Chưa có'}</Text>
            <Text type="secondary" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>{r.touristId?.email}</Text>
          </div>
        </Space>
      )
    },
    {
      title: 'Hướng dẫn viên',
      key: 'guide',
      width: 180,
      render: (_: any, r: any) => (
        <Space style={{ whiteSpace: 'nowrap' }}>
          <Avatar style={{ backgroundColor: '#10B981', flexShrink: 0 }}>
            {r.guideId?.userId?.fullName?.[0] || 'G'}
          </Avatar>
          <Text style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{r.guideId?.userId?.fullName || 'Chưa có'}</Text>
        </Space>
      )
    },
    {
      title: 'Ngày khởi hành',
      dataIndex: 'bookingDate',
      key: 'date',
      width: 140,
      render: (d: string) => <span style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{new Date(d).toLocaleDateString('vi-VN')}</span>
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'totalAmount',
      key: 'amount',
      width: 120,
      render: (a: number) => (
        <Text strong style={{ color: '#0F172A', fontSize: 14, whiteSpace: 'nowrap' }}>
          {formatVND(a)}
        </Text>
      )
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 130,
      render: (s: string) => {
        const c = STATUS_CONFIG[s] || { color: 'default', label: s };
        return <Tag color={c.color} style={{ whiteSpace: 'nowrap' }}>{c.label}</Tag>;
      }
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 100,
      render: (_: any, record: any) => (
        <Button
          type="text"
          icon={<EyeOutlined />}
          size="small"
          onClick={() => setSelectedBooking(record)}
          style={{ whiteSpace: 'nowrap' }}
        >
          Chi tiết
        </Button>
      )
    }
  ];

  const selectedStatusCfg = selectedBooking
    ? (STATUS_CONFIG[selectedBooking.status] || { color: 'default', label: selectedBooking.status })
    : null;

  return (
    <div className="animate-fade-in">
      {/* Top Welcome Banner */}
      <Card
        style={{
          background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #0ea5e9 100%)',
          borderRadius: 20,
          border: 'none',
          marginBottom: 24,
          boxShadow: '0 12px 30px rgba(99, 102, 241, 0.25)',
          overflow: 'hidden'
        }}
        styles={{ body: { padding: '28px 32px' } }}
      >
        <Row justify="space-between" align="middle" gutter={[24, 16]}>
          <Col xs={24} lg={16}>
            <Space style={{ marginBottom: 8 }}>
              <Tag color="cyan" icon={<CheckCircleFilled />} style={{ borderRadius: 20, padding: '2px 10px' }}>
                Hệ thống hoạt động ổn định
              </Tag>
            </Space>
            <Title level={2} style={{ color: '#fff', margin: '0 0 6px 0', fontWeight: 800 }}>
              Chào mừng trở lại, Quản trị viên LocalMate!
            </Title>
            <Paragraph style={{ color: 'rgba(255, 255, 255, 0.85)', margin: 0, fontSize: 15 }}>
              Tổng quan tình hình hoạt động nền tảng hôm nay. Bạn có {stats.pendingGuides || 0} hồ sơ hướng dẫn viên đang chờ xét duyệt.
            </Paragraph>
          </Col>
          <Col xs={24} lg={8} style={{ textAlign: 'right' }}>
            <Space wrap>
              <Button
                icon={<SyncOutlined spin={loading} />}
                onClick={loadData}
                style={{ background: 'rgba(255, 255, 255, 0.2)', border: 'none', color: '#fff', fontWeight: 600, borderRadius: 10 }}
              >
                Làm mới
              </Button>
              {stats.pendingGuides > 0 && (
                <Button
                  // Not type="primary": index.css forces a gradient background on .ant-btn-primary
                  // with !important, which hid this white button's purple label.
                  icon={<ArrowRightOutlined />}
                  onClick={() => navigate('/guides')}
                  style={{ background: '#fff', color: '#4f46e5', border: 'none', fontWeight: 700, borderRadius: 10 }}
                >
                  Duyệt hồ sơ ({stats.pendingGuides})
                </Button>
              )}
            </Space>
          </Col>
        </Row>
      </Card>

      {/* 5 KPI Stat Cards (Responsive CSS Grid) */}
      <div className="kpi-grid">
        {[
          { title: 'Tổng người dùng', value: stats.totalUsers || 0, icon: <UserOutlined />, color: '#6366F1', bg: '#EEF2FF' },
          { title: 'HDV đang hoạt động', value: stats.totalGuides || 0, icon: <TeamOutlined />, color: '#10B981', bg: '#ECFDF5' },
          { title: 'Tổng số tour đặt', value: stats.totalBookings || 0, icon: <CalendarOutlined />, color: '#F59E0B', bg: '#FFFBEB' },
          { title: 'Doanh thu hoa hồng sàn', value: formatVND(stats.totalRevenue || 0), icon: <DollarOutlined />, color: '#0EA5E9', bg: '#F0F9FF' },
          { title: 'Hồ sơ chờ duyệt', value: stats.pendingGuides || 0, icon: <ClockCircleOutlined />, color: '#EF4444', bg: '#FEF2F2', growth: (stats.pendingGuides || 0) > 0 ? 'Cần xử lý' : undefined },
        ].map(stat => (
          <Card className="stat-card-hover" style={{ borderRadius: 16 }} key={stat.title}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                backgroundColor: stat.bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: stat.color,
                fontSize: 20
              }}>
                {stat.icon}
              </div>
              {/* Only real signals here: no growth figure is computed by the backend yet. */}
              {stat.growth ? (
                <Tag color="red" style={{ borderRadius: 12, fontSize: 10 }}>
                  {stat.growth}
                </Tag>
              ) : null}
            </div>
            <Text type="secondary" style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 4 }}>
              {stat.title}
            </Text>
            <Statistic
              value={stat.value}
              valueStyle={{ fontSize: 24, fontWeight: 700, color: '#0F172A' }}
              loading={loading}
            />
          </Card>
        ))}
      </div>

      {/* Recharts Analytics Charts (from /admin/reports) */}
      <Row gutter={[20, 20]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={16}>
          <Card
            title={
              <Space>
                <CompassOutlined style={{ color: '#6366F1' }} />
                <Text strong style={{ fontSize: 16 }}>Xu hướng doanh thu & tăng trưởng</Text>
              </Space>
            }
            extra={<Tag color="indigo">{revenueData.length} kỳ gần nhất</Tag>}
          >
            <ResponsiveContainer width="100%" height={290}>
              <AreaChart data={revenueData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} tickLine={false} tickFormatter={formatMonthShort} />
                <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} width={56} tickFormatter={formatVNDShort} />
                <Tooltip labelFormatter={(m: any) => `Tháng ${String(formatMonthShort(m)).replace('T', '')}`}
                  contentStyle={{ background: '#0F172A', borderRadius: 12, color: '#fff', border: 'none' }}
                  formatter={(v: any) => [formatVND(v), 'Doanh thu']}
                />
                <Area type="monotone" dataKey="revenue" stroke="#6366F1" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card
            title={
              <Space>
                <CalendarOutlined style={{ color: '#0EA5E9' }} />
                <Text strong style={{ fontSize: 16 }}>Số lượng đặt tour</Text>
              </Space>
            }
          >
            <ResponsiveContainer width="100%" height={290}>
              <BarChart data={revenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={12} tickLine={false} tickFormatter={formatMonthShort} />
                <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  labelFormatter={(m: any) => `Tháng ${String(formatMonthShort(m)).replace('T', '')}`}
                  formatter={(v: any) => [v, 'Số tour']}
                  contentStyle={{ background: '#0F172A', borderRadius: 12, color: '#fff', border: 'none' }} />
                <Bar dataKey="bookings" fill="#0EA5E9" radius={[6, 6, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Recent Bookings Table */}
      <Card
        title={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text strong style={{ fontSize: 16 }}>Hoạt động đặt tour gần đây</Text>
            <Button type="link" onClick={() => navigate('/bookings')}>
              Xem tất cả tour <ArrowRightOutlined />
            </Button>
          </div>
        }
      >
        <Table
          columns={bookingColumns}
          dataSource={recentBookings}
          rowKey="_id"
          pagination={false}
          loading={loading}
          scroll={{ x: 800 }}
        />
      </Card>

      {/* Details Modal */}
      <Modal
        title={`Chi tiết đơn tour #${selectedBooking?._id?.slice(-6).toUpperCase()}`}
        open={!!selectedBooking}
        onCancel={() => setSelectedBooking(null)}
        footer={null}
        width={550}
      >
        {selectedBooking && selectedStatusCfg && (
          <div style={{ padding: '8px 0', fontSize: 14 }}>
            <p><strong>Khách du lịch:</strong> {selectedBooking.touristId?.fullName} ({selectedBooking.touristId?.email})</p>
            <p><strong>Hướng dẫn viên:</strong> {selectedBooking.guideId?.userId?.fullName || 'Chưa có'}</p>
            <p><strong>Ngày khởi hành:</strong> {new Date(selectedBooking.bookingDate).toLocaleDateString('vi-VN')}</p>
            <p><strong>Tổng tiền:</strong> {formatVND(selectedBooking.totalAmount)}</p>
            <p><strong>Trạng thái:</strong> <Tag color={selectedStatusCfg.color}>{selectedStatusCfg.label}</Tag></p>
          </div>
        )}
      </Modal>
    </div>
  );
}
