import { t as __tr } from "@/lib/i18n";
import type { NewAssetType } from "@/lib/types";

const ASSET_TYPE_LABELS: Record<NewAssetType, string> = {
  app: __tr("应用"),
  endpoint: __tr("接口"),
  ip: "IP",
  root_domain: __tr("根域名"),
  service: __tr("服务"),
  subdomain: __tr("子域名"),
};

const TASK_ASSET_SOURCE_LABELS: Record<string, string> = {
  agent: __tr("Agent 发现"),
  anchor: __tr("黑板锚点"),
  api: __tr("资产 API"),
  company: __tr("企业关联"),
  legacy: __tr("历史关联"),
  manual: __tr("人工加入"),
  system: __tr("系统关联"),
  task: __tr("任务初始化"),
};

export function taskAssetTypeLabel(type: NewAssetType): string {
  return ASSET_TYPE_LABELS[type];
}

export function taskAssetSourceLabel(source: string): string {
  return TASK_ASSET_SOURCE_LABELS[source] ?? source;
}
