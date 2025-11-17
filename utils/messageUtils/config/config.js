const iconv = require('iconv-lite');

// Html 模式+禁止预览
const defaultOptions = {
  parse_mode: "HTML",
  disable_web_page_preview: true,
};

// UTF-8 文本格式化
const formatText = (text) => {
  return iconv
    .encode(iconv.decode(Buffer.from(text), "utf-8"), "utf-8")
    .toString();
};


module.exports = {
  defaultOptions,         // Html 模式+禁止预览
  formatText,             // UTF-8 文本格式化
};

