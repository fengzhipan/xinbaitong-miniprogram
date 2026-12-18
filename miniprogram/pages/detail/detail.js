const RAW = require('../../data/quotes.js')

const COLORS = ['黑', '白', '银', '金', '蓝', '绿', '紫', '红', '粉', '灰', '青', '橙', '钛', '星光', '午夜色', '远峰蓝']

function money(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function modelKey(name) {
  let s = String(name || '')
  s = s.replace(/\((原封|激活|国补)\)/g, '')
  s = s.replace(/[（(][^（）()]{1,8}[)）]$/, '')
  COLORS.forEach(function (c) {
    s = s.split(c + '色').join('').split(c).join('')
  })
  return s.replace(/[\s\-_·]+$/g, '')
}

Page({
  data: {
    ok: false,
    name: '',
    priceText: '',
    brand: '',
    cat: '',
    tag: '',
    dateStr: '',
    others: [],
    phone: '',
    wechat: '',
    address: '',
    hours: ''
  },

  onLoad(query) {
    const app = getApp()
    /* 数据源跟首页保持一致：启动拉回来的最新报价优先，内置数据兜底 */
    const payload = app.globalData.quotes || BUNDLED
    const items = payload.items || []

    /* 用「型号 + 价格」定位，避免数据刷新后按序号点错行 */
    const name = decodeURIComponent(query.n || '')
    const price = Number(query.p)
    let it = null
    for (let i = 0; i < items.length; i++) {
      if (items[i].name === name && Number(items[i].price) === price) { it = items[i]; break }
    }
    if (!it) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].name === name) { it = items[i]; break }
      }
    }
    if (!it) {
      this.setData({ ok: false })
      return
    }
    const mk = modelKey(it.name)
    const same = items
      .filter(function (x) { return modelKey(x.name) === mk })
      .sort(function (a, b) { return Number(a.price) - Number(b.price) })

    const others = same.map(function (x, i) {
      return {
        name: x.name,
        tag: x.tag || '—',
        priceText: money(x.price),
        best: i === 0
      }
    })

    wx.setNavigationBarTitle({ title: it.brand + ' 报价' })

    this.item = it
    this.setData({
      ok: true,
      name: it.name,
      priceText: money(it.price),
      brand: it.brand,
      cat: it.cat,
      tag: it.tag || '未标注渠道',
      dateStr: (payload.updatedAt || '').slice(0, 10),
      others: others,
      phone: app.globalData.phone,
      wechat: app.globalData.wechat,
      address: app.globalData.address,
      hours: app.globalData.hours
    })
  },

  callPhone() {
    wx.makePhoneCall({ phoneNumber: this.data.phone })
  },

  copyAll() {
    const it = this.item
    const text = it.name + '  报价 ¥' + it.price + (it.tag ? '（' + it.tag + '）' : '') + '\n新佰通通讯 · ' + this.data.phone
    wx.setClipboardData({
      data: text,
      success: function () { wx.showToast({ title: '型号和价格已复制', icon: 'none' }) }
    })
  },

  copyWechat() {
    wx.setClipboardData({
      data: this.data.wechat,
      success: function () { wx.showToast({ title: '微信号已复制', icon: 'none' }) }
    })
  },

  back() {
    wx.navigateBack({ delta: 1 })
  }
})
