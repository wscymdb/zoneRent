import React, { useState, useCallback, useMemo, useEffect } from "react";
import RoutePanel from "./RoutePanel";
import { Button, Tooltip, message } from "antd";
import { SettingOutlined } from "@ant-design/icons";
import "./index.less";
import AMapContainer from "@/components/AmapContainer";
import SystemConfigModal, { STORAGE_KEYS } from "@/components/SystemConfig";
import AiDrawer from "./AiDrawer";
import { sessionCache } from "@/utils";

const MAP_CENTER: [number, number] = [120.159, 30.266];

const AMapPage: React.FC = () => {
  // 选点状态
  const [origin, setOrigin] = useState<[number, number] | undefined>();
  const [originName, setOriginName] = useState("");
  const [destination, setDestination] = useState<
    [number, number] | undefined
  >();
  const [destinationName, setDestinationName] = useState("");

  // 地图设置状态
  const [visibleLines, setVisibleLines] = useState<string[]>([]);

  // 核心搜索参数 (实时同步)
  const [searchTarget, setSearchTarget] = useState<"origin" | "destination">(
    "origin",
  );
  const [offsetKm, setOffsetKm] = useState(0);
  const [floatRadius, setFloatRadius] = useState(2);
  const [totalDistance, setTotalDistance] = useState(0);
  const [viaPoints, setViaPoints] = useState<[number, number][]>([]);

  const [pickMode, setPickMode] = useState<"none" | "origin" | "destination">(
    "none",
  );

  // 租房搜索状态
  const [smartSearchTrigger, setSmartSearchTrigger] = useState(0);
  const [rentResults, setRentResults] = useState<any[]>([]);
  const [isSearchingRent, setIsSearchingRent] = useState(false);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);
  const [isSystemConfigOpen, setIsSystemConfigOpen] = useState(false);
  const [activePoiId, setActivePoiId] = useState<string | null>(null);

  // 搜索偏好设置
  const [searchFilters, setSearchFilters] = useState<string[]>([]);

  // 从 sessionStorage 获取 Key
  const activeApiKey = useMemo(() => {
    return sessionCache.getCache(STORAGE_KEYS.AMAP_KEY);
  }, []);

  const activeSecurityCode = useMemo(() => {
    return sessionCache.getCache(STORAGE_KEYS.AMAP_SECURITY);
  }, []);

  const activeCity = "杭州";

  // 挂载时检查是否配置了 Key，如果没有则弹出配置
  useEffect(() => {
    const key = sessionCache.getCache(STORAGE_KEYS.AMAP_KEY);
    const security = sessionCache.getCache(STORAGE_KEYS.AMAP_SECURITY);
    if (!key || !security) {
      setTimeout(() => {
        setIsSystemConfigOpen(true);
        message.info("请先配置高德地图 API Key 以正式开启功能");
      }, 500);
    }
  }, []);

  const handleSearchStart = useCallback(() => setIsSearchingRent(true), []);
  const handleSearchEnd = useCallback(() => setIsSearchingRent(false), []);
  const handleRentResultsReady = useCallback((results: any[]) => {
    setRentResults(results);
    setIsAiDrawerOpen(true);
  }, []);

  // 处理地图选点
  const handleMapClick = useCallback(
    (lnglat: { lng: number; lat: number }) => {
      if (pickMode === "origin") {
        setOrigin([lnglat.lng, lnglat.lat]);
        setOriginName(
          `地图位置 (${lnglat.lng.toFixed(3)}, ${lnglat.lat.toFixed(3)})`,
        );
        setPickMode("none");
      } else if (pickMode === "destination") {
        setDestination([lnglat.lng, lnglat.lat]);
        setDestinationName(
          `地图位置 (${lnglat.lng.toFixed(3)}, ${lnglat.lat.toFixed(3)})`,
        );
        setPickMode("none");
      }
    },
    [pickMode],
  );

  return (
    <div className="amap-page">
      <AMapContainer
        center={MAP_CENTER}
        zoom={12}
        origin={origin}
        destination={destination}
        visibleLines={visibleLines}
        searchTarget={searchTarget}
        offsetKm={offsetKm}
        floatRadius={floatRadius}
        smartSearchTrigger={smartSearchTrigger}
        onTotalDistanceChange={setTotalDistance}
        onSearchStart={handleSearchStart}
        onSearchEnd={handleSearchEnd}
        onRentResultsReady={handleRentResultsReady}
        onMapClick={handleMapClick}
        apiKey={activeApiKey}
        securityJsCode={activeSecurityCode}
        city={activeCity}
        activePoiId={activePoiId}
        onPoiSelect={(poi) => {
          setActivePoiId(poi.id);
          setIsAiDrawerOpen(true);
        }}
        onOffsetKmChange={setOffsetKm}
        onOriginChange={(pos, name) => {
          setOrigin(pos);
          if (name) setOriginName(name);
        }}
        onDestinationChange={(pos, name) => {
          setDestination(pos);
          if (name) setDestinationName(name);
        }}
        viaPoints={viaPoints}
        onPathChange={(newPath) => {
          // 只保留起终点之间的拐点
          if (newPath.length > 2) {
            setViaPoints(newPath.slice(1, -1));
          } else {
            setViaPoints([]);
          }
        }}
      />

      <div className="system-config-btn">
        <Tooltip title="系统设置" placement="right">
          <Button
            type="primary"
            shape="circle"
            icon={<SettingOutlined />}
            size="large"
            onClick={() => setIsSystemConfigOpen(true)}
          />
        </Tooltip>
      </div>

      <SystemConfigModal
        open={isSystemConfigOpen}
        onClose={() => setIsSystemConfigOpen(false)}
      />

      <RoutePanel
        origin={origin}
        originName={originName}
        destination={destination}
        destinationName={destinationName}
        searchTarget={searchTarget}
        onSearchTargetChange={setSearchTarget}
        offsetKm={offsetKm}
        onOffsetKmChange={setOffsetKm}
        floatRadius={floatRadius}
        onFloatRadiusChange={setFloatRadius}
        totalDistance={totalDistance}
        visibleLines={visibleLines}
        onVisibleLinesChange={setVisibleLines}
        pickMode={pickMode}
        setPickMode={setPickMode}
        loading={isSearchingRent}
        city={activeCity}
        onOriginChange={(pos, name) => {
          setOrigin(pos);
          if (name) setOriginName(name);
        }}
        onDestinationChange={(pos, name) => {
          setDestination(pos);
          if (name) setDestinationName(name);
        }}
        onClear={() => {
          setOrigin(undefined);
          setOriginName("");
          setDestination(undefined);
          setDestinationName("");
          setRentResults([]);
          setOffsetKm(0);
        }}
        onSmartSearch={() => {
          setSmartSearchTrigger(Date.now());
        }}
        searchFilters={searchFilters}
        onSearchFiltersChange={setSearchFilters}
      />

      <AiDrawer
        open={isAiDrawerOpen}
        onClose={() => setIsAiDrawerOpen(false)}
        rentResults={rentResults}
        loading={isSearchingRent}
        activePoiId={activePoiId}
        onPoiSelect={(poi) => setActivePoiId(poi.id)}
      />
    </div>
  );
};

export default AMapPage;
