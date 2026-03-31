import React, { useMemo, useEffect } from "react";
import { Drawer, List, Typography, Card, Empty, Collapse, Button } from "antd";
import {
  EnvironmentOutlined,
  CompassOutlined,
  ShoppingOutlined,
  CarOutlined,
  CloseOutlined
} from "@ant-design/icons";

const { Text, Title } = Typography;

interface RentResultProps {
  open: boolean;
  onClose: () => void;
  rentResults: any[];
  loading: boolean;
  activePoiId?: string | null;
  onPoiSelect?: (poi: any) => void;
}

const RentResultDrawer: React.FC<RentResultProps> = ({
  open,
  onClose,
  rentResults,
  loading,
  activePoiId,
  onPoiSelect,
}) => {

  // 过滤并处理小区列表
  const communities = useMemo(() => {
    return rentResults
      .filter(poi => !poi.name.includes('地铁站'))
      .sort((a, b) => (a.distance || 0) - (b.distance || 0));
  }, [rentResults]);

  // 联动：当外部点击地图 marker 时，自动滚动列表到对应项
  useEffect(() => {
    if (activePoiId && open) {
      const element = document.getElementById(`poi-card-${activePoiId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [activePoiId, open]);

  return (
    <Drawer
      title={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', paddingRight: 40 }}>
          <Text strong style={{ fontSize: '16px' }}>搜寻结果 ({communities.length})</Text>
        </div>
      }
      placement="left"
      onClose={onClose}
      open={open}
      width={380}
      mask={false}
      closable={false}
      extra={
        <Button 
          type="text" 
          icon={<CloseOutlined />} 
          onClick={onClose} 
          style={{ position: 'absolute', right: 16, top: 16 }}
        />
      }
      className="rent-result-drawer"
    >
      {communities.length > 0 ? (
        <List
          dataSource={communities}
          renderItem={(item) => {
            const isActive = activePoiId === item.id;
            return (
              <Card
                id={`poi-card-${item.id}`}
                size="small"
                hoverable
                onClick={() => onPoiSelect?.(item)}
                style={{
                  marginBottom: 12,
                  borderRadius: '8px',
                  border: isActive ? '2px solid #1890ff' : '1px solid #f0f0f0',
                  backgroundColor: isActive ? '#f0f7ff' : '#fff',
                  transition: 'all 0.3s',
                  boxShadow: isActive ? '0 4px 12px rgba(24,144,255,0.15)' : 'none'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <Title level={5} style={{ margin: 0, fontSize: '14px', color: isActive ? '#1890ff' : 'inherit' }}>
                      {item.name}
                    </Title>
                  </div>
                  
                  <div style={{ fontSize: '11px', color: '#999', marginBottom: 6 }}>
                    <EnvironmentOutlined /> {item.address}
                  </div>

                  {item.distance && (
                    <div style={{ fontSize: '12px', color: isActive ? '#1890ff' : '#666', fontWeight: 500, marginBottom: 8 }}>
                      距搜寻中心: <Text strong style={{ color: isActive ? '#1890ff' : '#666' }}>{(item.distance / 1000).toFixed(2)}</Text> km
                    </div>
                  )}

                  <Collapse 
                    ghost 
                    size="small"
                    expandIconPosition="end"
                    style={{ borderTop: '1px dashed #f0f0f0', marginTop: 4 }}
                    items={[{
                      key: 'details',
                      label: <span style={{ fontSize: '11px', color: '#666' }}>周边配套简讯</span>,
                      children: (
                        <div style={{ fontSize: '11px', padding: '0 4px' }}>
                          <div style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <CompassOutlined style={{ color: '#52c41a' }} />
                            <Text type="secondary">交通配套：</Text> 
                            <Text strong>{item.name.includes('地铁') || item.address.includes('地铁') ? '步行直达地铁' : '约 800m-1.5km'}</Text>
                          </div>
                          <div style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <ShoppingOutlined style={{ color: '#faad14' }} />
                            <Text type="secondary">核心商业：</Text> 
                            <Text strong>{item.name.includes('广场') || item.name.includes('中心') ? '楼下即是商圈' : '周边 1km 内有超市'}</Text>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <CarOutlined style={{ color: '#1890ff' }} />
                            <Text type="secondary">搜寻建议：</Text> 
                            <Text strong>建议结合地图地铁图查看</Text>
                          </div>
                        </div>
                      )
                    }]}
                  />
                </div>
              </Card>
            );
          }}
        />
      ) : (
        <Empty
          style={{ marginTop: 80 }}
          description={
            loading
              ? "正在扫描路径周边房源..."
              : "暂无结果，请调整搜寻半径后重新分析"
          }
        />
      )}
    </Drawer>
  );
};

export default RentResultDrawer;
