import React, { useEffect } from "react";
import { Modal, Form, Input, Button, message } from "antd";
import { SettingOutlined } from "@ant-design/icons";
import { sessionCache } from "@/utils";
import "./index.less";

interface SystemConfigProps {
  open: boolean;
  onClose: () => void;
}

const STORAGE_KEYS = {
  AMAP_KEY: "amap_api_key",
  AMAP_SECURITY: "amap_security_js_code",
  SYSTEM_CITY: "system_city",
};

const SystemConfigModal: React.FC<SystemConfigProps> = ({ open, onClose }) => {
  const [form] = Form.useForm();

  const isConfigured = !!(
    sessionCache.getCache(STORAGE_KEYS.AMAP_KEY) &&
    sessionCache.getCache(STORAGE_KEYS.AMAP_SECURITY)
  );

  useEffect(() => {
    if (open) {
      const savedKey = sessionCache.getCache(STORAGE_KEYS.AMAP_KEY) || "";
      const savedSecurity =
        sessionCache.getCache(STORAGE_KEYS.AMAP_SECURITY) || "";
      form.setFieldsValue({
        apiKey: savedKey,
        securityJsCode: savedSecurity,
        city: "杭州",
      });
    }
  }, [open, form]);

  const handleSave = (values: any) => {
    sessionCache.setCache(STORAGE_KEYS.AMAP_KEY, values.apiKey);
    sessionCache.setCache(STORAGE_KEYS.AMAP_SECURITY, values.securityJsCode);
    message.success("配置已保存到当前会话");
    onClose();
    // 强制刷新页面以应用新配置，因为 AMap 实例已存在
    window.location.reload();
  };

  return (
    <Modal
      title={
        <span>
          <SettingOutlined /> 系统配置
        </span>
      }
      open={open}
      onCancel={onClose}
      footer={null}
      closable={isConfigured}
      mask={{ closable: isConfigured }}
      keyboard={isConfigured}
      centered
      width={600}
      className="system-config-modal"
    >
      <div style={{ marginBottom: 20, color: "#666" }}>
        {!isConfigured && (
          <p style={{ color: "#ff4d4f", fontWeight: "bold" }}>
            ⚠️ 检测到尚未配置高德地图密钥，请填写后开始使用。
          </p>
        )}
        请填写您的 Web 端授权信息。配置仅保存在当前会话（Session）中。
      </div>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSave}
        initialValues={{
          apiKey: "",
          securityJsCode: "",
          city: "杭州",
        }}
      >
        <Form.Item
          label="高德地图 API Key"
          name="apiKey"
          rules={[{ required: true, message: "请输入 AMap Key" }]}
        >
          <Input placeholder="请输入您的 Web 端开发者 Key" />
        </Form.Item>
        <Form.Item
          label="高德地图安全密钥 (securityJsCode)"
          name="securityJsCode"
          rules={[{ required: true, message: "请输入安全密钥" }]}
        >
          <Input.Password placeholder="请输入您的安全密钥" />
        </Form.Item>
        <Form.Item label="默认显示城市 (目前仅支持杭州)" name="city">
          <Input disabled />
        </Form.Item>
        <Form.Item style={{ marginBottom: 0 }}>
          <Button type="primary" htmlType="submit" block size="large">
            {isConfigured ? "更新并重启地图" : "保存并初始化地图"}
          </Button>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default SystemConfigModal;
export { STORAGE_KEYS };
