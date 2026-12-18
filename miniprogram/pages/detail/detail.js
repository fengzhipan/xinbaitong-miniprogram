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
    const idx = Number(query.i)
    const it = (RAW.items || [])[idx]
    if (!it) {
      this.setData({ ok: false })
      return
    }
    const mk = modelKey(it.name)
    const same = (RAW.items || [])
      .map(function (x, i) { return { x: x, i: i } })
      .filter(function (o) { return modelKey(o.x.name) === mk })
      .sort(function (a, b) { return Number(a.x.price) - Number(b.x.price) })

    const others = same.map(function (o, i) {
      return {
        name: o.x.name,
        tag: o.x.tag || '—',
        priceText: money(o.x.price),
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
      dateStr: (RAW.updatedAt || '').slice(0, 10),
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
