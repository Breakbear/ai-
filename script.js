// script.js
// AI对话生成图片 - 完整功能版本
// 功能：图片生成、AI聊天、积分系统、模式切换、对话持久化

(function () {
  // DOM 元素
  const chat = document.getElementById('chat');
  const form = document.getElementById('composer');
  const input = document.getElementById('promptInput');
  const imageCountSelect = document.getElementById('imageCount');
  const clearBtn = document.getElementById('clearBtn');
  const exportBtn = document.getElementById('exportBtn');

  // 对话数据存储
  let conversations = [];
  const STORAGE_KEY = 'ai-chat-conversations';

  // 积分系统
  const CREDITS_STORAGE = 'ai-chat-credits';
  const CREDITS_PER_IMAGE = 5;
  const INITIAL_CREDITS = 10000;
  let currentCredits = INITIAL_CREDITS;
  const creditsCountElement = document.getElementById('creditsCount');

  // 硅基流动 API 配置
  const API_CONFIG = {
    imageUrl: 'https://api.siliconflow.cn/v1/images/generations',
    chatUrl: 'https://api.siliconflow.cn/v1/chat/completions',
    modelsUrl: 'https://api.siliconflow.cn/v1/models',
    apiKey: '', // 从 localStorage 加载
    imageModel: 'Kwai-Kolors/Kolors',
    chatModel: 'Qwen/QwQ-32B',
    imageSize: '1024x1024',
    numInferenceSteps: 20,
    guidanceScale: 7.5
  };

  // API Key 管理
  const API_KEY_STORAGE = 'siliconflow-api-key';
  const modal = document.getElementById('apiKeyModal');
  const apiKeyBtn = document.getElementById('apiKeyBtn');
  const apiKeyInput = document.getElementById('apiKeyInput');
  const saveApiKeyBtn = document.getElementById('saveApiKey');
  const cancelApiKeyBtn = document.getElementById('cancelApiKey');
  const closeModalBtn = document.getElementById('closeModal');
  const rechargeBtn = document.getElementById('rechargeBtn');

  // 模式切换相关元素
  const imageModeBtn = document.getElementById('imageModeBtn');
  const chatModeBtn = document.getElementById('chatModeBtn');
  const imageControls = document.getElementById('imageControls');
  const chatControls = document.getElementById('chatControls');
  const sendBtnText = document.getElementById('sendBtnText');

  // 当前模式：'image' 或 'chat'
  let currentMode = 'image';
  const CHAT_COST = 1; // 聊天每次消耗1积分

  // 工具：创建元素
  function el(tag, className, attrs) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, v);
      }
    }
    return node;
  }

  // 工具：滚动到底部
  function scrollToBottom() {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'smooth'
    });
  }

  // 工具：当前时间戳字符串，用于命名下载文件
  function nowStamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return (
      d.getFullYear() +
      pad(d.getMonth() + 1) +
      pad(d.getDate()) +
      '-' +
      pad(d.getHours()) +
      pad(d.getMinutes()) +
      pad(d.getSeconds())
    );
  }

  // 生成随机种子，让每次图片不同
  function generateSeed(prompt) {
    return encodeURIComponent(
      `${prompt}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    );
  }

  // 积分管理功能
  function loadCredits() {
    try {
      const saved = localStorage.getItem(CREDITS_STORAGE);
      if (saved !== null) {
        currentCredits = parseInt(saved, 10);
      } else {
        currentCredits = INITIAL_CREDITS;
        saveCredits();
      }
      updateCreditsDisplay();
    } catch (e) {
      console.warn('加载积分失败:', e);
      currentCredits = INITIAL_CREDITS;
      updateCreditsDisplay();
    }
  }

  function saveCredits() {
    try {
      localStorage.setItem(CREDITS_STORAGE, currentCredits.toString());
    } catch (e) {
      console.warn('保存积分失败:', e);
    }
  }

  function updateCreditsDisplay() {
    creditsCountElement.textContent = currentCredits.toLocaleString();
    
    // 积分不足时添加警告样式
    if (currentCredits < CREDITS_PER_IMAGE) {
      creditsCountElement.classList.add('low');
    } else {
      creditsCountElement.classList.remove('low');
    }
  }

  function consumeCredits(cost) {
    if (currentCredits >= cost) {
      currentCredits -= cost;
      saveCredits();
      updateCreditsDisplay();
      return true;
    }
    return false;
  }

  function checkCreditsAvailable(cost) {
    return currentCredits >= cost;
  }

  // 持久化：保存对话到 localStorage
  function saveConversations() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch (e) {
      console.warn('保存对话失败:', e);
    }
  }

  // 持久化：从 localStorage 加载对话
  function loadConversations() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        conversations = JSON.parse(saved);
        renderConversations();
      }
    } catch (e) {
      console.warn('加载对话失败:', e);
      conversations = [];
    }
  }

  // 渲染所有对话（用于页面加载时恢复）
  function renderConversations() {
    chat.innerHTML = '';
    conversations.forEach(conv => {
      if (conv.type === 'user') {
        appendUserMessage(conv.text, false);
      } else if (conv.type === 'ai') {
        appendAIImageMessage(conv.prompt, conv.images, false);
      } else if (conv.type === 'ai-chat') {
        appendAIChatMessage(conv.content, false);
      }
    });
  }

  // 渲染用户文本气泡（右对齐）
  function appendUserMessage(text, save = true) {
    const msg = el('div', 'message user');
    const bubble = el('div', 'bubble');
    bubble.textContent = text;
    msg.appendChild(bubble);
    chat.appendChild(msg);
    scrollToBottom();

    if (save) {
      conversations.push({ type: 'user', text, timestamp: Date.now() });
      saveConversations();
    }
  }

  // 渲染加载动画气泡
  function appendLoadingMessage(mode = currentMode) {
    const msg = el('div', 'message ai');
    msg.setAttribute('data-loading', 'true');
    const bubble = el('div', 'bubble loading-bubble');
    
    const loadingText = el('span', 'loading-text');
    loadingText.textContent = mode === 'image' ? '正在生成图片' : '正在生成回答';
    
    const dots = el('div', 'loading-dots');
    for (let i = 0; i < 3; i++) {
      dots.appendChild(el('div', 'loading-dot'));
    }
    
    bubble.appendChild(loadingText);
    bubble.appendChild(dots);
    msg.appendChild(bubble);
    chat.appendChild(msg);
    scrollToBottom();
    
    return msg;
  }

  // 移除加载动画
  function removeLoadingMessage() {
    const loading = chat.querySelector('[data-loading="true"]');
    if (loading) {
      loading.remove();
    }
  }

  // 渲染 AI 文字回复气泡
  function appendAIChatMessage(content, save = true) {
    const msg = el('div', 'message ai');
    const bubble = el('div', 'bubble');
    
    // 处理换行
    const lines = content.split('\n');
    lines.forEach((line, index) => {
      if (index > 0) {
        bubble.appendChild(el('br'));
      }
      const textNode = document.createTextNode(line);
      bubble.appendChild(textNode);
    });

    msg.appendChild(bubble);
    chat.appendChild(msg);
    scrollToBottom();

    if (save) {
      conversations.push({ 
        type: 'ai-chat', 
        content, 
        timestamp: Date.now() 
      });
      saveConversations();
    }
  }

  // 渲染 AI 图片气泡（左对齐）- 支持异步生成
  async function appendAIImageMessage(prompt, images = null, save = true) {
    const count = images ? images.length : parseInt(imageCountSelect.value);
    
    const msg = el('div', 'message ai');
    const bubble = el('div', 'bubble image-bubble');
    
    // 如果没有预生成的图片，需要调用 API 生成
    let generatedImages;
    if (images) {
      generatedImages = images;
    } else {
      try {
        generatedImages = await generateImages(prompt, count);
      } catch (error) {
        console.error('生成图片失败:', error);
        // 显示错误消息
        const errorText = el('div', 'error-message');
        errorText.textContent = '图片生成失败，请稍后重试';
        errorText.style.color = '#ef4444';
        errorText.style.padding = '12px';
        bubble.appendChild(errorText);
        msg.appendChild(bubble);
        chat.appendChild(msg);
        scrollToBottom();
        return;
      }
    }
    
    // 图片网格容器
    const grid = el('div', 'images-grid');
    grid.className = `images-grid count-${count}`;
    
    generatedImages.forEach((imageData, index) => {
      const item = el('div', 'image-item');
      const img = el('img', '', {
        src: imageData.url,
        alt: `AI 生成图片 ${index + 1}：${prompt}`
      });
      
      // 如果是降级到占位图，添加提示
      if (imageData.fallback) {
        const fallbackTip = el('div', 'fallback-tip');
        fallbackTip.textContent = '(演示图片)';
        fallbackTip.style.fontSize = '12px';
        fallbackTip.style.color = '#94a3b8';
        fallbackTip.style.textAlign = 'center';
        fallbackTip.style.marginTop = '4px';
        item.appendChild(fallbackTip);
      }
      
      const actions = el('div', 'image-actions');
      const downloadBtn = el('button', 'btn', { type: 'button' });
      downloadBtn.textContent = '下载';
      downloadBtn.addEventListener('click', () => downloadImage(imageData.url, prompt, index + 1));
      
      actions.appendChild(downloadBtn);
      item.appendChild(img);
      item.appendChild(actions);
      grid.appendChild(item);
    });

    // 重新生成按钮
    const regenerateBtn = el('button', 'btn regenerate-btn', { type: 'button' });
    regenerateBtn.textContent = '重新生成';
    regenerateBtn.addEventListener('click', () => regenerateImages(prompt, msg));

    bubble.appendChild(grid);
    bubble.appendChild(regenerateBtn);
    msg.appendChild(bubble);
    chat.appendChild(msg);
    scrollToBottom();

    if (save) {
      conversations.push({ 
        type: 'ai', 
        prompt, 
        images: generatedImages, 
        timestamp: Date.now() 
      });
      saveConversations();
    }
  }

  // 模式切换功能
  function switchMode(mode) {
    currentMode = mode;
    
    // 更新按钮状态
    imageModeBtn.classList.toggle('active', mode === 'image');
    chatModeBtn.classList.toggle('active', mode === 'chat');
    
    // 切换控制区域
    imageControls.style.display = mode === 'image' ? 'flex' : 'none';
    chatControls.style.display = mode === 'chat' ? 'flex' : 'none';
    
    // 更新输入框提示和按钮文字
    if (mode === 'image') {
      input.placeholder = '输入你的提示词，例如：一只坐在月亮上的猫，赛博朋克风格';
      sendBtnText.textContent = '生成';
    } else {
      input.placeholder = '输入你想聊天的内容，AI 会为你扩写和回复...';
      sendBtnText.textContent = '发送';
    }
  }

  // 调用硅基流动 AI 聊天 API
  async function generateAIChat(message) {
    // 检查 API Key
    if (!API_CONFIG.apiKey || API_CONFIG.apiKey.trim() === '') {
      console.warn('API Key 未配置');
      return {
        content: `请先配置 API Key 才能使用聊天功能。\n\n点击右上角的"设置API"按钮，输入您的硅基流动 API Key。\n\n获取 API Key：https://cloud.siliconflow.cn`,
        fallback: true
      };
    }

    try {
      console.log('发送聊天请求:', { message, model: API_CONFIG.chatModel });
      
      const response = await fetch(API_CONFIG.chatUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${API_CONFIG.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: API_CONFIG.chatModel,
          messages: [
            {
              role: 'user',
              content: message
            }
          ]
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API 响应错误:', response.status, response.statusText, errorText);
        throw new Error(`API 请求失败: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      console.log('API 响应成功:', data);
      
      // 标准 OpenAI 格式响应解析
      const choice = data.choices[0];
      const messageContent = choice.message.content;
      
      return {
        content: messageContent,
        usage: data.usage,
        model: data.model,
        finish_reason: choice.finish_reason
      };
    } catch (error) {
      console.error('AI 聊天失败:', error);
      
      // 根据错误类型提供不同的降级回复
      let fallbackMessage = '';
      if (error.message.includes('401')) {
        fallbackMessage = `API Key 无效或已过期。请检查您的 API Key 是否正确。\n\n错误信息：${error.message}`;
      } else if (error.message.includes('403')) {
        fallbackMessage = `API 访问被拒绝。请检查您的 API Key 权限。\n\n错误信息：${error.message}`;
      } else if (error.message.includes('429')) {
        fallbackMessage = `API 请求频率过高，请稍后重试。\n\n错误信息：${error.message}`;
      } else if (error.message.includes('NetworkError') || error.message.includes('fetch')) {
        fallbackMessage = `网络连接失败，请检查网络连接后重试。\n\n错误信息：${error.message}`;
      } else {
        fallbackMessage = `AI 聊天服务暂时不可用。\n\n这是一个模拟回复：关于"${message}"，这是一个很有趣的话题。由于当前网络或服务问题，无法提供完整的 AI 回复。请稍后重试或检查 API 配置。\n\n错误信息：${error.message}`;
      }
      
      return {
        content: fallbackMessage,
        fallback: true
      };
    }
  }

  // 调用硅基流动 AI 生图 API
  async function generateAIImage(prompt) {
    try {
      const response = await fetch(API_CONFIG.imageUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${API_CONFIG.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: API_CONFIG.imageModel,
          prompt: prompt,
          image_size: API_CONFIG.imageSize,
          batch_size: 1,
          seed: Math.floor(Math.random() * 4999999999),
          num_inference_steps: API_CONFIG.numInferenceSteps,
          guidance_scale: API_CONFIG.guidanceScale
        })
      });

      if (!response.ok) {
        throw new Error(`API 请求失败: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return {
        url: data.images[0].url,
        seed: data.seed,
        timings: data.timings
      };
    } catch (error) {
      console.error('AI 生图失败:', error);
      // 降级到占位图
      const seed = generateSeed(prompt);
      return {
        url: `https://picsum.photos/seed/${seed}/400/300`,
        seed: seed,
        fallback: true
      };
    }
  }

  // 生成多张图片（并发调用 API）
  async function generateImages(prompt, count) {
    const promises = [];
    for (let i = 0; i < count; i++) {
      promises.push(generateAIImage(`${prompt} (variation ${i + 1})`));
    }
    
    try {
      const results = await Promise.all(promises);
      return results;
    } catch (error) {
      console.error('批量生成图片失败:', error);
      // 降级到占位图
      const images = [];
      for (let i = 0; i < count; i++) {
        const seed = generateSeed(`${prompt}-${i}`);
        images.push({
          url: `https://picsum.photos/seed/${seed}/400/300`,
          seed: seed,
          fallback: true
        });
      }
      return images;
    }
  }

  // 重新生成图片
  async function regenerateImages(prompt, messageElement) {
    const imageCount = parseInt(imageCountSelect.value);
    const cost = imageCount * CREDITS_PER_IMAGE;
    
    // 检查积分是否足够
    if (!checkCreditsAvailable(cost)) {
      alert(`积分不足！重新生成 ${imageCount} 张图片需要 ${cost} 积分，当前积分：${currentCredits}`);
      return;
    }

    // 消耗积分
    if (!consumeCredits(cost)) {
      alert('积分消耗失败，请重试');
      return;
    }

    const loadingMsg = appendLoadingMessage();
    
    try {
      // 移除原消息
      messageElement.remove();
      
      // 生成新图片
      await appendAIImageMessage(prompt);
    } catch (error) {
      console.error('重新生成图片失败:', error);
      
      // 生成失败时退还积分
      currentCredits += cost;
      saveCredits();
      updateCreditsDisplay();
      
      // 显示错误消息
      const errorMsg = el('div', 'message ai');
      const errorBubble = el('div', 'bubble');
      errorBubble.textContent = '重新生成失败，积分已退还。请稍后重试。';
      errorBubble.style.color = '#ef4444';
      errorMsg.appendChild(errorBubble);
      chat.appendChild(errorMsg);
      scrollToBottom();
    } finally {
      // 移除加载动画
      removeLoadingMessage();
    }
  }

  // 下载图片（通过 fetch 转为 blob，触发下载）
  async function downloadImage(url, prompt, index = '') {
    try {
      const res = await fetch(url, { mode: 'cors', cache: 'no-store' });
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);

      const a = document.createElement('a');
      const suffix = index ? `-${index}` : '';
      a.href = objectUrl;
      a.download = `ai-image-${nowStamp()}${suffix}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();

      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      console.error('下载失败：', err);
      alert('下载失败，请稍后重试。');
    }
  }

  // 清空对话
  function clearConversations() {
    if (confirm('确定要清空所有对话记录吗？此操作不可撤销。')) {
      conversations = [];
      chat.innerHTML = '';
      saveConversations();
    }
  }

  // 导出对话为 JSON
  function exportConversations() {
    if (conversations.length === 0) {
      alert('暂无对话记录可导出。');
      return;
    }

    const exportData = {
      exportTime: new Date().toISOString(),
      totalConversations: conversations.length,
      conversations: conversations
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-chat-export-${nowStamp()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();

    URL.revokeObjectURL(url);
  }

  // 提交处理：根据模式处理聊天或生图
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;

    if (currentMode === 'chat') {
      // 聊天模式
      if (!checkCreditsAvailable(CHAT_COST)) {
        alert(`积分不足！聊天需要 ${CHAT_COST} 积分，当前积分：${currentCredits}`);
        return;
      }

      appendUserMessage(text);
      input.value = '';
      autoResizeTextarea(); // 重置高度

      // 消耗积分
      if (!consumeCredits(CHAT_COST)) {
        alert('积分消耗失败，请重试');
        return;
      }

      // 显示加载动画
      const loadingMsg = appendLoadingMessage();

      try {
        // 调用 AI 聊天 API
        const chatResult = await generateAIChat(text);
        removeLoadingMessage();
        appendAIChatMessage(chatResult.content);
      } catch (error) {
        console.error('聊天失败:', error);
        
        // 聊天失败时退还积分
        currentCredits += CHAT_COST;
        saveCredits();
        updateCreditsDisplay();
        
        removeLoadingMessage();
        appendAIChatMessage('抱歉，聊天服务暂时不可用，积分已退还。请稍后重试。');
      }
    } else {
      // 生图模式
      const imageCount = parseInt(imageCountSelect.value);
      const cost = imageCount * CREDITS_PER_IMAGE;
      
      // 检查积分是否足够
      if (!checkCreditsAvailable(cost)) {
        alert(`积分不足！生成 ${imageCount} 张图片需要 ${cost} 积分，当前积分：${currentCredits}`);
        return;
      }

      appendUserMessage(text);
      input.value = '';
      autoResizeTextarea(); // 重置高度

      // 消耗积分
      if (!consumeCredits(cost)) {
        alert('积分消耗失败，请重试');
        return;
      }

      // 显示加载动画
      const loadingMsg = appendLoadingMessage();

      try {
        // 调用真实的 AI 生图 API
        await appendAIImageMessage(text);
      } catch (error) {
        console.error('生成图片失败:', error);
        
        // 生成失败时退还积分
        currentCredits += cost;
        saveCredits();
        updateCreditsDisplay();
        
        // 显示错误消息
        const errorMsg = el('div', 'message ai');
        const errorBubble = el('div', 'bubble');
        errorBubble.textContent = '抱歉，图片生成失败，积分已退还。请检查网络连接或稍后重试。';
        errorBubble.style.color = '#ef4444';
        errorMsg.appendChild(errorBubble);
        chat.appendChild(errorMsg);
        scrollToBottom();
      } finally {
        // 移除加载动画
        removeLoadingMessage();
      }
    }
  });

  // 输入框回车也能发送（更显式触发）
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      // 触发表单提交
      if (typeof form.requestSubmit === 'function') {
        form.requestSubmit();
      } else {
        form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      }
    }
  });

  // 充值积分功能
  function rechargeCredits() {
    const options = [
      { amount: 1000, price: '¥10' },
      { amount: 5000, price: '¥45' },
      { amount: 10000, price: '¥80' },
      { amount: 50000, price: '¥350' }
    ];

    let message = '选择充值套餐：\n\n';
    options.forEach((option, index) => {
      message += `${index + 1}. ${option.amount.toLocaleString()} 积分 - ${option.price}\n`;
    });
    message += '\n请输入选项编号 (1-4)，或输入 0 取消：';

    const choice = prompt(message);
    const choiceNum = parseInt(choice);

    if (choiceNum >= 1 && choiceNum <= 4) {
      const selectedOption = options[choiceNum - 1];
      if (confirm(`确认充值 ${selectedOption.amount.toLocaleString()} 积分，费用 ${selectedOption.price}？\n\n（这是演示功能，实际不会扣费）`)) {
        currentCredits += selectedOption.amount;
        saveCredits();
        updateCreditsDisplay();
        alert(`充值成功！获得 ${selectedOption.amount.toLocaleString()} 积分\n当前积分：${currentCredits.toLocaleString()}`);
      }
    } else if (choiceNum !== 0) {
      alert('无效选择，请重试');
    }
  }

  // textarea 自适应高度
  function autoResizeTextarea() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
  }

  // 模式切换事件
  imageModeBtn.addEventListener('click', () => switchMode('image'));
  chatModeBtn.addEventListener('click', () => switchMode('chat'));

  // textarea 输入事件
  input.addEventListener('input', autoResizeTextarea);

  // 充值按钮
  rechargeBtn.addEventListener('click', rechargeCredits);

  // 清空对话按钮
  clearBtn.addEventListener('click', clearConversations);

  // 导出 JSON 按钮
  exportBtn.addEventListener('click', exportConversations);

  // API Key 管理函数
  function loadApiKey() {
    try {
      const savedKey = localStorage.getItem(API_KEY_STORAGE);
      if (savedKey) {
        API_CONFIG.apiKey = savedKey;
        updateApiStatus(true);
      } else {
        updateApiStatus(false);
      }
    } catch (e) {
      console.warn('加载 API Key 失败:', e);
      updateApiStatus(false);
    }
  }

  function saveApiKey(key) {
    try {
      localStorage.setItem(API_KEY_STORAGE, key);
      API_CONFIG.apiKey = key;
      updateApiStatus(true);
    } catch (e) {
      console.error('保存 API Key 失败:', e);
      alert('保存失败，请检查浏览器设置');
    }
  }

  function updateApiStatus(connected) {
    const existingStatus = apiKeyBtn.querySelector('.api-status');
    if (existingStatus) {
      existingStatus.remove();
    }

    const status = el('span', `api-status ${connected ? 'connected' : 'disconnected'}`);
    const dot = el('span', 'api-status-dot');
    const text = el('span');
    text.textContent = connected ? 'AI已连接' : '需配置API';
    
    status.appendChild(dot);
    status.appendChild(text);
    apiKeyBtn.appendChild(status);
  }

  // 弹窗控制
  function showApiKeyModal() {
    apiKeyInput.value = API_CONFIG.apiKey;
    modal.style.display = 'flex';
    apiKeyInput.focus();
  }

  function hideApiKeyModal() {
    modal.style.display = 'none';
    apiKeyInput.value = '';
  }

  // 事件监听
  apiKeyBtn.addEventListener('click', showApiKeyModal);
  closeModalBtn.addEventListener('click', hideApiKeyModal);
  cancelApiKeyBtn.addEventListener('click', hideApiKeyModal);

  saveApiKeyBtn.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    if (!key) {
      alert('请输入有效的 API Key');
      return;
    }
    if (!key.startsWith('sk-')) {
      alert('API Key 格式不正确，应以 sk- 开头');
      return;
    }
    saveApiKey(key);
    hideApiKeyModal();
    alert('API Key 保存成功！现在可以使用真实的 AI 生图功能了。');
  });

  // 点击弹窗外部关闭
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      hideApiKeyModal();
    }
  });

  // ESC 键关闭弹窗
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.style.display === 'flex') {
      hideApiKeyModal();
    }
  });

  // 页面加载时恢复对话、API Key 和积分
  function initializeApp() {
    loadCredits();
    loadApiKey();
    loadConversations();
    
    // 初始化模式
    switchMode('image');
    
    // 初始化 textarea 高度
    autoResizeTextarea();
  }

  // 初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
  } else {
    initializeApp();
  }
})();
