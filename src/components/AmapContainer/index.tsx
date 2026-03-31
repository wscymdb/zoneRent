import React, { useEffect, useRef, useState, useCallback } from "react";
import AMapLoader from "@amap/amap-jsapi-loader";
import { HZ_METRO_LINES } from "@/pages/Home/constants/amap";
import "./index.less";

interface AMapContainerProps {
  /** 地图中心点 [lng, lat] */
  center?: [number, number];
  /** 初始缩放级别 */
  zoom?: number;
  /** 地图样式 */
  mapStyle?: string;
  /** 需要显示的地铁线路名称列表 */
  visibleLines?: string[];
  /** 起点坐标 [lng, lat] */
  origin?: [number, number];
  /** 终点坐标 [lng, lat] */
  destination?: [number, number];
  /** 搜索重心: 'origin' | 'destination' */
  searchTarget?: "origin" | "destination";
  /** 沿线偏移距离 (km) */
  offsetKm?: number;
  /** 浮动搜索半径 (km) */
  floatRadius?: number;
  /** 智能搜索触发时间戳 */
  smartSearchTrigger?: number;
  /** 总路线长度变化回调 */
  onTotalDistanceChange?: (km: number) => void;
  /** 点击地图回调 */
  onMapClick?: (lnglat: { lng: number; lat: number }) => void;
  /** 房源搜索结果回调 */
  onRentResultsReady?: (results: any[]) => void;
  /** 搜索开始回调 */
  onSearchStart?: () => void;
  /** 搜索结束回调 */
  onSearchEnd?: () => void;
  /** 高德 Web端开发者Key */
  apiKey?: string;
  /** 安全密钥 (2.0 必填) */
  securityJsCode?: string;
  /** 当前选中的 POI ID */
  activePoiId?: string | null;
  /** 点击 POI 回调 */
  onPoiSelect?: (poi: any) => void;
  /** 沿线偏移距离变化回调 */
  onOffsetKmChange?: (km: number) => void;
  /** 起点变化回调 */
  onOriginChange?: (lnglat: [number, number], name?: string) => void;
  /** 终点变化回调 */
  onDestinationChange?: (lnglat: [number, number], name?: string) => void;
  /** 途经点列表 */
  viaPoints?: [number, number][];
  /** 路径发生变化回调 (含起终点) */
  onPathChange?: (path: any[]) => void;
  /** 当前查询的城市 */
  city?: string;
}

const AMapContainer: React.FC<AMapContainerProps> = ({
  center = [120.159, 30.266],
  zoom = 11,
  mapStyle = "amap://styles/normal",
  visibleLines = [],
  origin,
  destination,
  searchTarget = "origin",
  offsetKm = 0,
  floatRadius = 2,
  smartSearchTrigger = 0,
  onTotalDistanceChange,
  onMapClick,
  onRentResultsReady,
  onSearchStart,
  onSearchEnd,
  apiKey = "您的Web端开发者Key",
  securityJsCode = "您的安全密钥",
  activePoiId,
  onPoiSelect,
  onOffsetKmChange,
  onOriginChange,
  onDestinationChange,
  viaPoints = [],
  onPathChange,
  city = "杭州",
}) => {
  const mapRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lineLayerRef = useRef<any[]>([]);
  const bufferLayerRef = useRef<any[]>([]);
  const rentLayerRef = useRef<any[]>([]);
  const metroLayerRef = useRef<any[]>([]);
  const poiMarkerMap = useRef<Map<string, any>>(new Map());
  const placeSearchRef = useRef<any>(null);
  const infoWindowRef = useRef<any>(null);
  const polyEditorRef = useRef<any>(null);

  const centerDotRef = useRef<any>(null);
  const searchCircleRef = useRef<any>(null);

  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [position, setPosition] = useState<{ lng: number; lat: number } | null>(
    null,
  );

  const clearLineLayer = useCallback(() => {
    if (mapRef.current) {
      if (polyEditorRef.current) {
        polyEditorRef.current.close();
        polyEditorRef.current = null;
      }
      lineLayerRef.current.forEach((overlay) => mapRef.current.remove(overlay));
      lineLayerRef.current = [];
    }
  }, []);

  const clearBufferLayer = useCallback(() => {
    if (mapRef.current) {
      bufferLayerRef.current.forEach((overlay) =>
        mapRef.current.remove(overlay),
      );
      bufferLayerRef.current = [];
      centerDotRef.current = null;
      searchCircleRef.current = null;
    }
  }, []);

  const clearRentLayer = useCallback(() => {
    if (mapRef.current) {
      rentLayerRef.current.forEach((overlay) => mapRef.current.remove(overlay));
      rentLayerRef.current = [];
      poiMarkerMap.current.clear();
      if (infoWindowRef.current) infoWindowRef.current.close();
    }
  }, []);

  const clearMetroLayer = useCallback(() => {
    if (mapRef.current) {
      metroLayerRef.current.forEach((overlay) =>
        mapRef.current.remove(overlay),
      );
      metroLayerRef.current = [];
    }
  }, []);

  const onMapClickRef = useRef(onMapClick);
  useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  useEffect(() => {
    (window as any)._AMapSecurityConfig = { securityJsCode };

    AMapLoader.load({
      key: apiKey,
      version: "2.0",
      plugins: [
        "AMap.Scale",
        "AMap.ToolBar",
        "AMap.ControlBar",
        "AMap.LineSearch",
        "AMap.PlaceSearch",
        "AMap.GeometryUtil",
        "AMap.PolylineEditor",
      ],
    })
      .then((AMap) => {
        const map = new AMap.Map(containerRef.current, {
          center,
          zoom,
          mapStyle,
          viewMode: "3D",
          pitch: 35,
        });

        // 核心修正：使用更兼容的配置，确保在不同城市、不同比例下都能返回结果
        placeSearchRef.current = new AMap.PlaceSearch({
          city,
          citylimit: false, // 允许跨城或超出城市边界搜索
          extensions: "all",
          pageSize: 100,
          type: "120300|120303|120301|120302|120201", // 商务住宅、住宅小区等
        });

        map.addControl(new AMap.Scale());
        map.addControl(new AMap.ToolBar());
        map.addControl(new AMap.ControlBar());

        map.on("click", (e: any) => {
          const { lng, lat } = e.lnglat;
          setPosition({ lng, lat });
          onMapClickRef.current?.({ lng, lat });
        });

        mapRef.current = map;
        setIsMapLoaded(true);
      })
      .catch((e: any) => console.error("高德地图加载失败:", e));

    return () => {
      if (mapRef.current) {
        mapRef.current.destroy();
        mapRef.current = null;
      }
    };
  }, [apiKey, securityJsCode, center, city, mapStyle, zoom]);

  const calculateOffsetPointSync = useCallback(
    (path: any[], currentOffsetKm: number) => {
      if (!(window as any).AMap?.GeometryUtil || path.length < 2)
        return path[0]?.lnglat || path[0];
      const AMap = (window as any).AMap;
      const targetDist = Math.max(0, currentOffsetKm * 1000);
      let currentDist = 0;

      for (let i = 0; i < path.length - 1; i++) {
        const p1 = path[i].lnglat || path[i];
        const p2 = path[i + 1].lnglat || path[i + 1];
        if (!p1 || !p2) continue;
        const segmentDist = AMap.GeometryUtil.distance(p1, p2);
        if (currentDist + segmentDist >= targetDist) {
          const remainingDist = targetDist - currentDist;
          const ratio = segmentDist === 0 ? 0 : remainingDist / segmentDist;
          const lng = p1.lng + (p2.lng - p1.lng) * ratio;
          const lat = p1.lat + (p2.lat - p1.lat) * ratio;
          return new AMap.LngLat(lng, lat);
        }
        currentDist += segmentDist;
      }
      const lastP = path[path.length - 1];
      return lastP?.lnglat || lastP;
    },
    [],
  );

  useEffect(() => {
    if (!isMapLoaded || !mapRef.current || !(window as any).AMap) return;
    clearMetroLayer();
    if (visibleLines.length === 0) return;

    const AMap = (window as any).AMap;
    const lineSearch = new AMap.LineSearch({ city, extensions: "all" });

    visibleLines.forEach((lineName) => {
      const lineInfo = HZ_METRO_LINES.find((l) => l.name === lineName);
      if (!lineInfo) return;

      lineSearch.search(lineInfo.name, (status: string, result: any) => {
        if (status === "complete" && result.info === "OK") {
          const path = result.lineInfo[0].path;
          const polyline = new AMap.Polyline({
            path,
            strokeColor: lineInfo.color,
            strokeWeight: 6,
            strokeOpacity: 0.8,
            zIndex: 50,
          });
          mapRef.current.add(polyline);
          metroLayerRef.current.push(polyline);
        }
      });
    });
  }, [visibleLines, isMapLoaded, city, clearMetroLayer]);

  useEffect(() => {
    if (!isMapLoaded || !mapRef.current || !(window as any).AMap) return;
    const AMap = (window as any).AMap;
    clearLineLayer();
    clearBufferLayer();

    if (!origin || !destination) return;

    const start = new AMap.LngLat(origin[0], origin[1]);
    const end = new AMap.LngLat(destination[0], destination[1]);
    const vPoints = viaPoints.map((p) => new AMap.LngLat(p[0], p[1]));
    const fullPath = [start, ...vPoints, end];

    const totalDistMeters = AMap.GeometryUtil.distanceOfLine(fullPath);
    onTotalDistanceChange?.(totalDistMeters / 1000);

    const polyline = new AMap.Polyline({
      path: fullPath,
      strokeColor: "#1890ff",
      strokeWeight: 6,
      strokeOpacity: 0.6,
      lineJoin: "round",
      lineCap: "round",
      zIndex: 80,
    });

    const actualPath =
      searchTarget === "origin" ? fullPath : [...fullPath].reverse();
    const initPoint = calculateOffsetPointSync(actualPath, offsetKm);

    const centerDot = new AMap.Marker({
      position: initPoint,
      anchor: "center",
      zIndex: 120,
      draggable: false,
      content: `<div class="center-dot ${searchTarget}" title="仅通过侧边栏滑块调节偏移"></div>`,
    });
    centerDotRef.current = centerDot;

    const circle = new AMap.Circle({
      center: initPoint,
      radius: floatRadius * 1000,
      fillColor: searchTarget === "origin" ? "#52c41a" : "#f5222d",
      fillOpacity: 0.15,
      strokeColor: searchTarget === "origin" ? "#52c41a" : "#f5222d",
      strokeWeight: 2,
      strokeDasharray: [10, 10],
      strokeStyle: "dashed",
    });
    searchCircleRef.current = circle;

    const polyEditor = new AMap.PolylineEditor(mapRef.current, polyline);
    polyEditor.open();

    const handlePathAdjust = () => {
      const currentPath = polyline.getPath();
      const currentTotalDist = AMap.GeometryUtil.distanceOfLine(currentPath);
      onTotalDistanceChange?.(currentTotalDist / 1000);

      const calcPath =
        searchTarget === "origin" ? currentPath : [...currentPath].reverse();
      const newPPoint = calculateOffsetPointSync(calcPath, offsetKm);

      if (centerDotRef.current) centerDotRef.current.setPosition(newPPoint);
      if (searchCircleRef.current) searchCircleRef.current.setCenter(newPPoint);

      onPathChange?.(currentPath.map((p: any) => [p.lng, p.lat]));
    };

    polyEditor.on("adjust", handlePathAdjust);
    polyEditor.on("addnode", handlePathAdjust);
    polyEditor.on("removenode", handlePathAdjust);
    polyEditorRef.current = polyEditor;

    const sMarker = new AMap.Marker({
      position: start,
      anchor: "bottom-center",
      zIndex: 110,
      draggable: true,
      content: `<div class="custom-route-marker start" title="点击或拖拽修改起点"><div class="marker-dot"></div></div>`,
    });
    const eMarker = new AMap.Marker({
      position: end,
      anchor: "bottom-center",
      zIndex: 110,
      draggable: true,
      content: `<div class="custom-route-marker end" title="点击或拖拽修改终点"><div class="marker-dot"></div></div>`,
    });

    sMarker.on("dragend", (e: any) => {
      onOriginChange?.(
        [e.lnglat.lng, e.lnglat.lat],
        `地图地点 (${e.lnglat.lng.toFixed(3)}, ${e.lnglat.lat.toFixed(3)})`,
      );
    });
    eMarker.on("dragend", (e: any) => {
      onDestinationChange?.(
        [e.lnglat.lng, e.lnglat.lat],
        `地图地点 (${e.lnglat.lng.toFixed(3)}, ${e.lnglat.lat.toFixed(3)})`,
      );
    });

    mapRef.current.add([polyline, sMarker, eMarker, centerDot, circle]);
    lineLayerRef.current.push(polyline, sMarker, eMarker);
    bufferLayerRef.current.push(centerDot, circle);
  }, [
    origin,
    destination,
    viaPoints,
    searchTarget,
    offsetKm,
    floatRadius,
    isMapLoaded,
    calculateOffsetPointSync,
    clearBufferLayer,
    clearLineLayer,
    onTotalDistanceChange,
    onOriginChange,
    onDestinationChange,
    onOffsetKmChange,
    onPathChange,
  ]);

  const lastTriggerRef = useRef(0);
  useEffect(() => {
    if (
      !smartSearchTrigger ||
      smartSearchTrigger === lastTriggerRef.current ||
      !isMapLoaded ||
      !origin ||
      !destination
    )
      return;
    lastTriggerRef.current = smartSearchTrigger;
    const AMap = (window as any).AMap;

    onSearchStart?.();
    const start = new AMap.LngLat(origin[0], origin[1]);
    const end = new AMap.LngLat(destination[0], destination[1]);
    const vPoints = viaPoints.map((p) => new AMap.LngLat(p[0], p[1]));
    const fullPath = [start, ...vPoints, end];

    const actualPath =
      searchTarget === "origin" ? fullPath : [...fullPath].reverse();
    const pPoint = calculateOffsetPointSync(actualPath, offsetKm);

    const allPois: any[] = [];
    const searchRecursive = (pageIndex: number) => {
      if (!placeSearchRef.current) return;
      placeSearchRef.current.setPageIndex(pageIndex);
      // 核心修正：使用最通用的关键词，提高检索成功率
      placeSearchRef.current.searchNearBy(
        "住宅小区",
        pPoint,
        floatRadius * 1000,
        (status: string, result: any) => {
          if (status === "complete" && result.poiList && result.poiList.pois) {
            allPois.push(...result.poiList.pois);
            const totalCount = result.poiList.count;
            const currentCount = allPois.length;
            // 继续尝试抓取，最多300个（20页 * 15条左右可达300，或者50页 * 10条）
            if (currentCount < totalCount && pageIndex < 25) {
              searchRecursive(pageIndex + 1);
            } else {
              finalizeSearch(allPois);
            }
          } else {
            finalizeSearch(allPois);
          }
        },
      );
    };

    const finalizeSearch = (pois: any[]) => {
      onSearchEnd?.();
      clearRentLayer();
      const validPois = pois.filter((p) => {
        const name = p.name || "";
        const forbiddenKeywords = [
          "酒店",
          "宾馆",
          "超市",
          "中心",
          "商场",
          "写字楼",
          "店",
          "中心",
        ];
        const typeStr = p.type || "";
        // 允许各种居住相关的分类，放宽一点过滤条件
        const isOfficialType =
          typeStr.startsWith("12") ||
          name.includes("小区") ||
          name.includes("花园") ||
          name.includes("苑") ||
          name.includes("新村") ||
          name.includes("家园");
        const isSpurious = forbiddenKeywords.some(
          (fk) => name.includes(fk) && !name.includes("小区"),
        ); // 防止排除“小区北门超市”时误杀“阳光小区”
        return isOfficialType && !isSpurious && !name.includes("公寓"); // 明确排除公寓
      });
      onRentResultsReady?.(validPois);

      validPois.forEach((poi: any) => {
        const marker = new AMap.Marker({
          position: poi.location,
          title: poi.name,
          extData: poi,
          offset: new AMap.Pixel(-13, -34),
          content: `<div class="rent-marker ${searchTarget}" id="marker-${poi.id}"><div class="marker-icon"><i class="anticon anticon-home"></i></div></div>`,
          zIndex: 150,
        });

        const updateInfoWindow = (p: any) => {
          if (!infoWindowRef.current) {
            infoWindowRef.current = new AMap.InfoWindow({
              offset: new AMap.Pixel(0, -32),
            });
          }
          infoWindowRef.current.setContent(
            `<div class="rent-info"><h4>${p.name}</h4><p>${p.address}</p><p>距搜索中心: ${(p.distance / 1000).toFixed(2)} km</p></div>`,
          );
          infoWindowRef.current.open(mapRef.current, p.location);
        };

        marker.on("click", () => {
          onPoiSelect?.(poi);
          updateInfoWindow(poi);
        });
        mapRef.current.add(marker);
        rentLayerRef.current.push(marker);
        poiMarkerMap.current.set(poi.id, marker);
      });
      if (rentLayerRef.current.length > 0)
        mapRef.current.setFitView(rentLayerRef.current);
    };

    searchRecursive(1);
  }, [
    smartSearchTrigger,
    isMapLoaded,
    city,
    clearRentLayer,
    onRentResultsReady,
    onSearchEnd,
    onSearchStart,
    calculateOffsetPointSync,
    destination,
    origin,
    floatRadius,
    searchTarget,
    onPoiSelect,
    viaPoints,
    offsetKm,
  ]);

  useEffect(() => {
    if (!isMapLoaded || !activePoiId || !mapRef.current) return;
    const marker = poiMarkerMap.current.get(activePoiId);
    if (marker) {
      const poiData = marker.getExtData();
      const pos = marker.getPosition();
      mapRef.current.setCenter(pos);
      if (!infoWindowRef.current) {
        const AMap = (window as any).AMap;
        infoWindowRef.current = new AMap.InfoWindow({
          offset: new AMap.Pixel(0, -32),
        });
      }
      infoWindowRef.current.setContent(
        `<div class="rent-info"><h4>${poiData.name}</h4><p>${poiData.address}</p><p>距搜索中心: ${(poiData.distance / 1000).toFixed(2)} km</p></div>`,
      );
      infoWindowRef.current.open(mapRef.current, pos);
      poiMarkerMap.current.forEach((m, id) => {
        const content = m.getContent();
        if (id === activePoiId) {
          if (!content.includes("active")) {
            m.setContent(content.replace("rent-marker", "rent-marker active"));
          }
        } else {
          m.setContent(content.replace(" active", ""));
        }
      });
    }
  }, [activePoiId, isMapLoaded]);

  return (
    <div className="amap-container">
      <div id="container" ref={containerRef} />
      {position && (
        <div className="map-info">
          经纬度: {position.lng.toFixed(6)}, {position.lat.toFixed(6)}
        </div>
      )}
    </div>
  );
};

export default AMapContainer;
