/**
 * Admin Module - 后台管理
 * 体验码生成、统计数据、记录查看
 */

const Admin = {
  // 管理员密码
  PASSWORD: 'mindbloom2026',

  /**
   * 进入后台页面时调用
   */
  onEnter() {
    const state = State.get();
    
    // 重置登录状态
    State.set({
      admin: { isLoggedIn: false, genProduct: 'basic' }
    });

    // 显示登录界面
    const loginSection = document.getElementById('admin-login-section');
    const dashboard = document.getElementById('admin-dashboard');
    
    if (loginSection) loginSection.style.display = 'flex';
    if (dashboard) dashboard.style.display = 'none';

    // 清空密码输入
    const pwdInput = document.getElementById('admin-pwd');
    if (pwdInput) pwdInput.value = '';
  },

  /**
   * 登录验证
   */
  login() {
    const pwdInput = document.getElementById('admin-pwd');
    const password = pwdInput ? pwdInput.value : '';

    if (password === this.PASSWORD) {
      State.set({ admin: { isLoggedIn: true, genProduct: 'basic' } });
      
      // 切换界面
      const loginSection = document.getElementById('admin-login-section');
      const dashboard = document.getElementById('admin-dashboard');
      
      if (loginSection) loginSection.style.display = 'none';
      if (dashboard) dashboard.style.display = 'flex';

      // 渲染数据
      this.renderDashboard();
      
      UI.showToast('欢迎进入后台');
    } else {
      UI.showToast('密码错误', true);
    }
  },

  /**
   * 渲染后台数据
   */
  renderDashboard() {
    const codes = Storage.getCodes();
    const records = Storage.getRecords();

    // 统计数据
    const stats = {
      basicUsed: 0,
      advancedUsed: 0,
      basicTotal: 0,
      advancedTotal: 0
    };

    Object.values(codes).forEach(code => {
      if (code.product === 'basic') {
        stats.basicTotal++;
        if (code.used) stats.basicUsed++;
      } else {
        stats.advancedTotal++;
        if (code.used) stats.advancedUsed++;
      }
    });

    // 渲染统计卡片
    const statGrid = document.getElementById('stat-grid');
    if (statGrid) {
      statGrid.innerHTML = `
        <div class="stat-card">
          <div class="stat-num">${stats.basicUsed}</div>
          <div class="stat-label">意识之境使用</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">${stats.advancedUsed}</div>
          <div class="stat-label">心灵花园使用</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">${stats.basicTotal}</div>
          <div class="stat-label">意识之境码总数</div>
        </div>
        <div class="stat-card">
          <div class="stat-num">${stats.advancedTotal}</div>
          <div class="stat-label">心灵花园码总数</div>
        </div>
      `;
    }

    // 渲染最近记录
    const recordList = document.getElementById('record-list');
    if (recordList) {
      const recent = records.slice(0, 10);
      
      if (recent.length === 0) {
        recordList.innerHTML = '<div style="font-size:12px;color:rgba(253,248,243,0.3);padding:10px">暂无记录</div>';
      } else {
        recordList.innerHTML = recent.map(r => {
          const date = new Date(r.time);
          const timeStr = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
          const productClass = r.product === 'basic' ? 'basic' : 'advanced';
          const productName = r.product === 'basic' ? '意识' : '花园';
          
          return `
            <div class="record-item">
              <span class="record-time">${timeStr}</span>
              <span class="record-product ${productClass}">${productName}</span>
              <span class="record-text">${r.nickname || '匿名'}</span>
            </div>
          `;
        }).join('');
      }
    }
  },

  /**
   * 选择生成码的产品类型
   * @param {string} product 'basic' | 'advanced'
   */
  selectGenProduct(product) {
    State.set({ admin: { ...State.get().admin, genProduct: product } });
    
    // 更新按钮样式
    const basicBtn = document.getElementById('gen-basic-btn');
    const advancedBtn = document.getElementById('gen-advanced-btn');
    
    if (basicBtn) {
      basicBtn.classList.toggle('selected', product === 'basic');
    }
    if (advancedBtn) {
      advancedBtn.classList.toggle('selected', product === 'advanced');
    }
  },

  /**
   * 生成体验码
   */
  generateCodes() {
    const countInput = document.getElementById('gen-count');
    const count = Math.min(20, Math.max(1, parseInt(countInput ? countInput.value : 5) || 5));
    
    const state = State.get();
    const product = state.admin.genProduct || 'basic';
    const prefix = product === 'basic' ? 'B' : 'A';
    
    const codes = Storage.getCodes();
    const generated = [];

    for (let i = 0; i < count; i++) {
      let code;
      do {
        code = prefix + String(Math.floor(1000 + Math.random() * 9000));
      } while (codes[code]);

      codes[code] = {
        created: Date.now(),
        used: false,
        product: product
      };
      generated.push(code);
    }

    Storage.saveCodes(codes);

    // 显示生成的码
    const container = document.getElementById('generated-codes');
    if (container) {
      container.innerHTML = generated.map(code => `
        <span class="code-chip" onclick="Admin.copyCode('${code}')" title="点击复制">${code}</span>
      `).join('');
    }

    // 刷新统计
    this.renderDashboard();

    UI.showToast(`已生成 ${count} 个体验码（${prefix}开头）`);
  },

  /**
   * 复制体验码到剪贴板
   * @param {string} code 体验码
   */
  copyCode(code) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).then(() => {
        UI.showToast(`已复制: ${code}`);
      }).catch(() => {
        this.fallbackCopy(code);
      });
    } else {
      this.fallbackCopy(code);
    }
  },

  /**
   * 备用复制方法
   */
  fallbackCopy(code) {
    const textarea = document.createElement('textarea');
    textarea.value = code;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    
    try {
      document.execCommand('copy');
      UI.showToast(`已复制: ${code}`);
    } catch (e) {
      UI.showToast('复制失败，请手动复制', true);
    }
    
    document.body.removeChild(textarea);
  },

  /**
   * 导出 CSV
   */
  exportCSV() {
    const records = Storage.getRecords();
    const codes = Storage.getCodes();

    let csv = '\uFEFF'; // BOM for Excel
    csv += '产品,昵称,性别,年龄,时间\n';

    records.forEach(r => {
      const date = new Date(r.time);
      const dateStr = date.toLocaleString('zh-CN');
      csv += `${r.product === 'basic' ? '意识之境' : '心灵花园'},${r.nickname || ''},${r.gender || ''},${r.age || ''},${dateStr}\n`;
    });

    // 添加未使用的码
    csv += '\n未使用的体验码\n';
    csv += '体验码,产品,生成时间\n';
    Object.entries(codes).forEach(([code, info]) => {
      if (!info.used) {
        const date = new Date(info.created);
        csv += `${code},${info.product === 'basic' ? '意识之境' : '心灵花园'},${date.toLocaleString('zh-CN')}\n`;
      }
    });

    // 下载
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mindbloom_export_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    UI.showToast('CSV 已导出');
  }
};

// 暴露到全局供 HTML 调用
window.Admin = Admin;
