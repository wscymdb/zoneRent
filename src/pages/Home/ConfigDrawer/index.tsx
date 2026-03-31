import React from "react";
import { Drawer, Checkbox, Button, Space, Divider, Typography } from "antd";
import { HZ_METRO_LINES } from "@/pages/Home/constants/amap";
import "./index.less";

const { Text, Title } = Typography;

interface ConfigDrawerProps {
  /** 是否可见 */
  open: boolean;
  /** 关闭回调 */
  onClose: () => void;
  /** 当前可见线路 */
  visibleLines: string[];
  /** 线路变更回调 */
  onVisibleLinesChange: (lines: string[]) => void;
}

const ConfigDrawer: React.FC<ConfigDrawerProps> = ({
  open,
  onClose,
  visibleLines,
  onVisibleLinesChange,
}) => {
  const selectAll = () => {
    onVisibleLinesChange(HZ_METRO_LINES.map((l) => l.name));
  };

  const deselectAll = () => {
    onVisibleLinesChange([]);
  };

  return (
    <Drawer
      title={
        <Title level={4} style={{ margin: 0 }}>
          地图设置
        </Title>
      }
      placement="right"
      onClose={onClose}
      open={open}
      width={360}
    >
      <section className="drawer-section">
        <div className="section-header">
          <Text strong>地铁线路显示</Text>
          <Space size="small">
            <Button type="link" size="small" onClick={selectAll}>
              全选
            </Button>
            <Button type="link" size="small" onClick={deselectAll}>
              清空
            </Button>
          </Space>
        </div>
        <Divider style={{ margin: "12px 0" }} />
        <Checkbox.Group
          value={visibleLines}
          onChange={(values) => onVisibleLinesChange(values as string[])}
          className="metro-checkbox-group"
        >
          <div className="checkbox-grid">
            {HZ_METRO_LINES.map((line) => (
              <div key={line.name} className="checkbox-item">
                <Checkbox value={line.name}>
                  <span
                    className="line-tag"
                    style={{ backgroundColor: line.color }}
                  />
                  {line.name}
                </Checkbox>
              </div>
            ))}
          </div>
        </Checkbox.Group>
      </section>
    </Drawer>
  );
};

export default ConfigDrawer;
