const RAW = require('../../data/quotes.js')

function countBy(list, key) {
  const map = {}
  list.forEach(function (it) {
    const v = it[key] || ''
    if (!v) return
    map[v] = (map[v] || 0) + 1
  })
  const arr = Object.keys(map).map(function (k) { return { name: k, count: map[k] } })
  arr.sort(function (a, b) { return b.count - a.count })
  return arr
}

Page({
  data: {
    updatedAt: '',
    total: 0,
    brandList: [],
    catList: [],
    tagList: [],
    brand: '全部',
    cat: '全部',
    tag: '全部',
    kw: '',
    list: [],
    pageSize: 40,
    hasMore: false,
    phone: '',
    wechat: ''
  },

  onLoad() {
    const app = getApp()
    const all = RAW.items || []
    this.all = all
    this.filtered = all

    const brands = [{ name: '全部', count: all.length }].concat(countBy(all, 'brand'))
    const cats = [{ name: '全部', count: all.length }].concat(countBy(all, 'cat'))
    const tags = [{ name: '全部', count: all.length }].concat(countBy(all, 'tag'))

    this.setData({
      updatedAt: RAW.updatedAt || '',
      total: all.length,
      brandList: brands,
      catList: cats,
      tagList: tags,
      phone: app.globalData.phone,
      wechat: app.globalData.wechat
    })
    this.apply()
  },

  apply() {
    const kw = (this.data.kw || '').trim().toLowerCase()
    const keys = kw ? kw.split(/\s+/) : []
    const b = this.data.brand
    const c = this.data.cat
    const t = this.data.tag

    const out = this.all.filter(function (it) {
      if (b !== '全部' && it.brand !== b) return false
      if (c !== '全部' && it.cat !== c) return false
      if (t !== '全部' && (it.tag || '') !== t) return false
      if (keys.length) {
        const text = (it.name || '').toLowerCase()
        for (let i = 0; i < keys.length; i++) {
          if (text.indexOf(keys[i]) === -1) return false
        }
      }
      return true
    })

    this.filtered = out
    this.setData({
      list: out.slice(0, this.data.pageSize),
      hasMore: out.length > this.data.pageSize
    })
  },

  onKw(e) {
    this.setData({ kw: e.detail.value })
    this.apply()
  },

  pickBrand(e) {
    this.setData({ brand: e.currentTarget.dataset.v })
    this.apply()
  },

  pickCat(e) {
    this.setData({ cat: e.currentTarget.dataset.v })
    this.apply()
  },

  pickTag(e) {
    this.setData({ tag: e.currentTarget.dataset.v })
    this.apply()
  },

  reset() {
    this.setData({ brand: '全部', cat: '全部', tag: '全部', kw: '' })
    this.apply()
  },

  loadMore() {
    if (!this.data.hasMore) return
    const next = this.data.list.concat(
      this.filtered.slice(this.data.list.length, this.data.list.length + this.data.pageSize)
    )
    this.setData({
      list: next,
      hasMore: this.filtered.length > next.length
    })
  },

  onReachBottom() {
    this.loadMore()
  },

  tapItem(e) {
    const it = e.currentTarget.dataset.item
    const phone = this.data.phone
    const label = it.tag ? '｜' + it.tag : ''
    wx.showModal({
      title: '¥' + it.price + label,
      content: it.name + '\n\n价格为当日渠道参考价，随行情变动，以门店当日确认为准。',
      confirmText: '打电话',
      cancelText: '知道了',
      success: function (res) {
        if (res.confirm) {
          wx.makePhoneCall({ phoneNumber: phone })
        }
      }
    })
  },

  copyItem(e) {
    const it = e.currentTarget.dataset.item
    const text = it.name + '  报价 ¥' + it.price + (it.tag ? '（' + it.tag + '）' : '')
    wx.setClipboardData({
      data: text,
      success: function () {
        wx.showToast({ title: '已复制型号与价格', icon: 'none' })
      }
    })
  },

  callPhone() {
    wx.makePhoneCall({ phoneNumber: this.data.phone })
  },

  copyWechat() {
    wx.setClipboardData({
      data: this.data.wechat,
      success: function () {
        wx.showToast({ title: '微信号已复制', icon: 'none' })
      }
    })
  }
})