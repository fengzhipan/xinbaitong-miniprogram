const BUNDLED = require('./data/quotes.js')

const API = 'https://xinbaitong.cn/data/quotes.json'
const CACHE_KEY = 'xb_quotes_cache_v1'

App({
  globalData: {
    phone: '18194303339',
    wechat: '18194303339',
    contact: '冯治攀',
    address: '甘肃省兰州市城关区华德大厦2楼B03',
    hours: '09:00 - 21:00',
    site: 'https://xinbaitong.cn',
    /* 当前使用的报价数据：优先缓存，其次小程序内置兜底数据 */
    quotes: null
  },

  _subs: [],

  onLaunch() {
    const cached = this.readCache()
    this.globalData.quotes = cached || BUNDLED
    /* 首屏不等待网络，先用缓存/内置数据渲染；随后后台拉取当日最新 */
    this.refreshQuotes()
  },

  readCache() {
    try {
      const c = wx.getStorageSync(CACHE_KEY)
      if (c && Array.isArray(c.items) && c.items.length > 100) return c
    } catch (e) {}
    return null
  },

  /* 页面订阅报价更新（数据拉回来后会回调，页面据此重排） */
  watchQuotes(fn) {
    if (this._subs.indexOf(fn) < 0) this._subs.push(fn)
  },

  offQuotes(fn) {
    this._subs = this._subs.filter(function (x) { return x !== fn })
  },

  refreshQuotes(cb) {
    const that = this
    wx.request({
      url: API,
      method: 'GET',
      timeout: 10000,
      success(res) {
        const d = res.data
        if (res.statusCode === 200 && d && Array.isArray(d.items) && d.items.length > 100) {
          that.globalData.quotes = d
          try {
            wx.setStorageSync(CACHE_KEY, { updatedAt: d.updatedAt, items: d.items })
          } catch (e) {}
          that._subs.forEach(function (fn) {
            try { fn(d) } catch (e) {}
          })
          if (cb) cb(null, d)
          return
        }
        if (cb) cb(new Error('bad payload'))
      },
      fail(err) {
        if (cb) cb(err)
      }
    })
  }
})
