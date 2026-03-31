import React, { useState, useCallback, useEffect } from "react";
import { localCache } from "@/utils";
import { Select, Button, Space, Divider, Typography, Slider, InputNumber, Segmented, Collapse, Tooltip, Checkbox } from "antd";
import { 
  AimOutlined, SearchOutlined, 
  HomeOutlined, EnvironmentOutlined,
  ArrowsAltOutlined, ControlOutlined, SettingOutlined,
  MenuUnfoldOutlined, MenuFoldOutlined,
  QuestionCircleOutlined
} from "@ant-design/icons";
import "./index.less";

const { Text } = Typography;
const { Panel } = Collapse;

interface RoutePanelProps {
  origin?: [number, number];
  originName?: string;
  destination?: [number, number];
  destinationName?: string;
  searchTarget: "origin" | "destination";
  onSearchTargetChange: (val: "origin" | "destination") => void;
  offsetKm: number;
  onOffsetKmChange: (val: number) => void;
  floatRadius: number;
  onFloatRadiusChange: (val: number) => void;
  totalDistance: number;
  visibleLines: string[];
  onVisibleLinesChange: (lines: string[]) => void;
  pickMode: "none" | "origin" | "destination";
  setPickMode: (mode: "none" | "origin" | "destination") => void;
  onOriginChange: (lnglat: [number, number] | undefined, name?: string) => void;
  onDestinationChange: (lnglat: [number, number] | undefined, name?: string) => void;
  onClear: () => void;
  onSmartSearch: () => void;
  loading?: boolean;
  city?: string;
  searchFilters: string[];
  onSearchFiltersChange: (filters: string[]) => void;
}

const HZ_METRO_OPTIONS = [
  '1号线', '2号线', '3号线', '4号线', '5号线', '6号线', 
  '7号线', '8号线', '9号线', '10号线', '16号线', '19号线'
];

const HISTORY_LIMIT = 5;
const STORAGE_KEYS = {
  ORIGIN_HISTORY: 'rent_history_origins',
  DESTINATION_HISTORY: 'rent_history_destinations'
};

interface HistoryItem {
  label: string;
  value: string;
  address: string;
}

const RoutePanel: React.FC<RoutePanelProps> = ({
  origin,
  originName,
  destination,
  destinationName,
  searchTarget,
  onSearchTargetChange,
  offsetKm,
  onOffsetKmChange,
  floatRadius,
  onFloatRadiusChange,
  totalDistance,
  visibleLines,
  onVisibleLinesChange,
  pickMode,
  setPickMode,
  onOriginChange,
  onDestinationChange,
  onClear,
  onSmartSearch,
  loading,
  city = '杭州',
  searchFilters,
  onSearchFiltersChange,
}) => {
  const [originOptions, setOriginOptions] = useState<HistoryItem[]>([]);
  const [destOptions, setDestOptions] = useState<HistoryItem[]>([]);
  const [isSearchingOrigin, setIsSearchingOrigin] = useState(false);
  const [isSearchingDest, setIsSearchingDest] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const [originHistory, setOriginHistory] = useState<HistoryItem[]>([]);
  const [destHistory, setDestHistory] = useState<HistoryItem[]>([]);

  // 加载搜索历史
  useEffect(() => {
    const oh = localCache.getCache(STORAGE_KEYS.ORIGIN_HISTORY) || [];
    const dh = localCache.getCache(STORAGE_KEYS.DESTINATION_HISTORY) || [];
    setOriginHistory(oh);
    setDestHistory(dh);
    setOriginOptions(oh);
    setDestOptions(dh);
  }, []);

  // 更新搜索历史
  const saveToHistory = useCallback((item: HistoryItem, type: 'origin' | 'destination') => {
    const key = type === 'origin' ? STORAGE_KEYS.ORIGIN_HISTORY : STORAGE_KEYS.DESTINATION_HISTORY;
    const current = localCache.getCache(key) || [];
    const filtered = current.filter((h: HistoryItem) => h.label !== item.label);
    const updated = [item, ...filtered].slice(0, HISTORY_LIMIT);
    localCache.setCache(key, updated);
    if (type === 'origin') {
      setOriginHistory(updated);
      setOriginOptions(updated);
    } else {
      setDestHistory(updated);
      setDestOptions(updated);
    }
  }, []);

  const handleSearch = useCallback((value: string, type: 'origin' | 'destination') => {
    const history = type === 'origin' ? originHistory : destHistory;
    const setOptions = type === 'origin' ? setOriginOptions : setDestOptions;
    const setIsSearching = type === 'origin' ? setIsSearchingOrigin : setIsSearchingDest;

    if (!value || !(window as any).AMap) {
      setOptions(history);
      return;
    }
    const AMap = (window as any).AMap;
    setIsSearching(true);
    AMap.plugin(["AMap.AutoComplete"], () => {
      const autoComplete = new AMap.AutoComplete({ city, citylimit: true });
      autoComplete.search(value, (status: string, result: any) => {
        setIsSearching(false);
        if (status === "complete" && result.tips) {
          const tips = result.tips
            .filter((t: any) => t.location)
            .map((t: any) => ({
              label: t.name,
              value: `${t.location.lng},${t.location.lat}`,
              address: t.address || "",
            }));
          setOptions(tips);
        } else {
          setOptions([]);
        }
      });
    });
  }, [city, originHistory, destHistory]);

  const [originTimer, setOriginTimer] = useState<any>(null);
  const [destTimer, setDestTimer] = useState<any>(null);

  const searchOriginDebounced = (val: string) => {
    if (originTimer) clearTimeout(originTimer);
    setOriginTimer(setTimeout(() => handleSearch(val, 'origin'), 500));
  };

  const searchDestDebounced = (val: string) => {
    if (destTimer) clearTimeout(destTimer);
    setDestTimer(setTimeout(() => handleSearch(val, 'destination'), 500));
  };

  const renderLabel = (tip: any) => (
    <Select.Option key={tip.value} value={tip.value} label={tip.label}>
      <div style={{ display: "flex", flexDirection: "column", padding: "4px 0" }}>
        <Space>
          <SearchOutlined style={{ color: "#1890ff" }} />
          <span style={{ fontWeight: 500 }}>{tip.label}</span>
        </Space>
        <span style={{ fontSize: "11px", color: "#999", marginLeft: "20px" }}>{tip.address}</span>
      </div>
    </Select.Option>
  );

  return (
    <div className={`route-panel-container ${isCollapsed ? 'is-collapsed' : ''}`}>
      {/* 最小化状态展示 */}
      <div className={`mini-trigger-wrapper ${isCollapsed ? 'active' : ''}`}>
        <Tooltip title="展开智能找房" placement="left">
          <Button 
            className="route-panel-mini"
            type="primary" 
            shape="circle" 
            size="large"
            icon={<MenuFoldOutlined />} 
            onClick={() => setIsCollapsed(false)}
          />
        </Tooltip>
      </div>

      {/* 展开状态内容 */}
      <div className="route-panel glass-morphism">
        <div className="panel-header">
          <Space size={8}>
            <HomeOutlined style={{ color: '#1890ff' }} />
            <h3 title={totalDistance > 0 ? `路线全长: ${totalDistance.toFixed(1)}km` : ""}>智能租房助手</h3>
          </Space>
          <div className="header-actions">
            {(origin || destination) && (
              <Button type="link" size="small" danger onClick={onClear} style={{ padding: '0 8px' }}>
                重置
              </Button>
            )}
            <Button 
              type="text" 
              size="small" 
              icon={<MenuUnfoldOutlined />} 
              onClick={() => setIsCollapsed(true)} 
            />
          </div>
        </div>

        <div className="route-inputs">
          <div className="input-item">
            <div className="point-dot origin" title="起点" />
            <Select
              showSearch
              placeholder="设置起点"
              showArrow={false}
              filterOption={false}
              onSearch={searchOriginDebounced}
              loading={isSearchingOrigin}
              onSelect={(val: string, option: any) => {
                const [lng, lat] = val.split(",").map(Number);
                onOriginChange([lng, lat], option.label);
                saveToHistory({ label: option.label, value: val, address: option.address || '' }, 'origin');
              }}
              value={originName || undefined}
              allowClear
              onClear={() => onOriginChange(undefined)}
              className="search-select"
              optionLabelProp="label"
              notFoundContent={null}
            >
              {originOptions.map(renderLabel)}
            </Select>
            <Button
              type={pickMode === "origin" ? "primary" : "default"}
              icon={<AimOutlined />}
              onClick={() => setPickMode(pickMode === "origin" ? "none" : "origin")}
            />
          </div>

          <div className="input-item">
            <div className="point-dot destination" title="终点" />
            <Select
              showSearch
              placeholder="设置终点"
              showArrow={false}
              filterOption={false}
              onSearch={searchDestDebounced}
              loading={isSearchingDest}
              onSelect={(val: string, option: any) => {
                const [lng, lat] = val.split(",").map(Number);
                onDestinationChange([lng, lat], option.label);
                saveToHistory({ label: option.label, value: val, address: option.address || '' }, 'destination');
              }}
              value={destinationName || undefined}
              allowClear
              onClear={() => onDestinationChange(undefined)}
              className="search-select"
              optionLabelProp="label"
              notFoundContent={null}
            >
              {destOptions.map(renderLabel)}
            </Select>
            <Button
              type={pickMode === "destination" ? "primary" : "default"}
              icon={<AimOutlined />}
              onClick={() => setPickMode(pickMode === "destination" ? "none" : "destination")}
            />
          </div>
        </div>

        <Collapse ghost expandIconPosition="end" style={{ marginTop: "8px" }}>
          <Panel 
            header={
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#666' }}>
                <SettingOutlined /> 地图叠加设置
                <Tooltip title="在地图上高亮显示选中的地铁线路，辅助您判断周边交通便利程度。" placement="top">
                  <QuestionCircleOutlined style={{ color: '#ccc', cursor: 'help' }} />
                </Tooltip>
              </span>
            } 
            key="settings"
          >
            <div className="config-section" style={{ padding: '0 4px' }}>
              <Select
                mode="multiple"
                placeholder="显示地铁线辅助找房"
                style={{ width: '100%' }}
                value={visibleLines}
                onChange={onVisibleLinesChange}
                maxTagCount="responsive"
                size="small"
              >
                {HZ_METRO_OPTIONS.map(line => (
                  <Select.Option key={line} value={line}>{line}</Select.Option>
                ))}
              </Select>
            </div>
          </Panel>
        </Collapse>

        <Divider style={{ margin: "12px 0 16px", borderColor: 'rgba(0,0,0,0.06)' }} />

        <div className="search-config">
          <Space direction="vertical" style={{ width: "100%" }} size="middle">
            <div className="config-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text type="secondary" style={{ fontSize: "12px" }}>参考端点 (0km 标记处)</Text>
              </div>
              <Segmented
                block
                size="small"
                value={searchTarget}
                onChange={(val) => {
                  onSearchTargetChange(val as any);
                  onOffsetKmChange(0); 
                }}
                options={[
                  { label: '起点侧', value: 'origin', icon: <EnvironmentOutlined style={{ color: '#52c41a', fontSize: '12px' }} /> },
                  { label: '终点侧', value: 'destination', icon: <EnvironmentOutlined style={{ color: '#f5222d', fontSize: '12px' }} /> },
                ]}
                className="glass-segmented"
              />
            </div>

            <div className="config-section">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Space size={4}>
                  <ArrowsAltOutlined style={{ color: '#1890ff', fontSize: '12px' }} />
                  <Text type="secondary" style={{ fontSize: "12px" }}>沿线偏移 (km)</Text>
                  <Tooltip title="选定参考端点后，沿直线路径移动搜索中心的距离。" placement="top">
                    <QuestionCircleOutlined style={{ color: '#ccc', cursor: 'help', fontSize: '11px' }} />
                  </Tooltip>
                </Space>
                {totalDistance > 0 && <Text type="secondary" style={{ fontSize: '11px', opacity: 0.8 }}>全长: {totalDistance.toFixed(1)}km</Text>}
              </div>
              <Slider 
                min={0} 
                max={totalDistance > 0 ? Math.ceil(totalDistance) : 50} 
                step={0.1}
                value={offsetKm} 
                onChange={onOffsetKmChange} 
                tooltip={{ formatter: (v) => `${v}km` }}
              />
            </div>

            <div className="config-section">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Space size={4}>
                  <ControlOutlined style={{ color: '#faad14', fontSize: '12px' }} />
                  <Text type="secondary" style={{ fontSize: "12px" }}>搜寻半径 (左右浮动 km)</Text>
                  <Tooltip title="以偏移点为中心，搜寻周边指定半径内的房源小区。" placement="top">
                    <QuestionCircleOutlined style={{ color: '#ccc', cursor: 'help', fontSize: '11px' }} />
                  </Tooltip>
                </Space>
                <InputNumber 
                  size="small" 
                  min={0.1} max={10} step={0.1}
                  value={floatRadius} 
                  onChange={(v) => v && onFloatRadiusChange(v)} 
                  variant="borderless"
                  style={{ width: 50, textAlign: 'right', fontSize: '12px' }}
                />
              </div>
              <Slider 
                min={0.1} max={10} step={0.1}
                value={floatRadius} 
                onChange={onFloatRadiusChange} 
                tooltip={{ formatter: (v) => `${v}km` }}
                trackStyle={{ backgroundColor: '#faad14' }}
                handleStyle={{ borderColor: '#faad14' }}
              />
            </div>

            <div className="config-section">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <Space size={4}>
                  <SearchOutlined style={{ color: '#000', fontSize: '12px' }} />
                  <Text type="secondary" style={{ fontSize: "12px" }}>辅助搜寻偏好</Text>
                </Space>
              </div>
              <Checkbox.Group 
                value={searchFilters}
                onChange={(vals) => onSearchFiltersChange(vals as string[])}
                style={{ width: '100%' }}
              >
                <div style={{ display: 'flex', gap: '16px' }}>
                  <Checkbox value="near_metro" style={{ fontSize: '12px' }}>近地铁</Checkbox>
                  <Checkbox value="has_mall" style={{ fontSize: '12px' }}>有商场</Checkbox>
                </div>
              </Checkbox.Group>
            </div>
            
            <div style={{ display: "flex", gap: "10px", marginTop: 4 }}>
              <Button 
                type="primary" 
                icon={<SearchOutlined />} 
                onClick={onSmartSearch}
                loading={loading}
                disabled={!origin || !destination}
                block
                className="glass-button"
              >
                分析当前路径房源
              </Button>
            </div>
          </Space>
        </div>
      </div>
    </div>
  );
};

export default RoutePanel;
