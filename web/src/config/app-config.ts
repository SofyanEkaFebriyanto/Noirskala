import { t as __tr } from "@/lib/i18n";
import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "Noirskala",
  version: packageJson.version,
  copyright: `© ${currentYear}, Noir.`,
  meta: {
    title: __tr("Noirskala — 自主渗透测试控制台"),
    description: __tr("LLM 驱动的自主渗透测试系统控制台"),
  },
};
