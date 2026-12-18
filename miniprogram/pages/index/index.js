const BUNDLED = require('../../data/quotes.js')

const BRAND_ORDER = ['苹果', '华为', '荣耀', '小米', 'vivo', 'OPPO', '摩托罗拉', '三星',
  '大疆', '小度', '诺基亚', 'SKG', '百合', '安盾']
const CAT_ORDER = ['手机', '平板', '手表/穿戴', '电脑', '耳机/音响', '智能/生态', '配件']

const PRICE_RANGES = [
  { key: '', label: '全部' },
  { key: '0-999', label: '0-999' },
  { key: '1000-1999', label: '1000-1999' },
  { key: '2000-2999', label: '2000-2999' },
  { key: '3000-3999', label: '3000-3999' },
  { key: '4000+', label: '4000以上' }
]

const COLORS = ['黑', '白', '银', '金', '蓝', '绿', '紫', '红', '粉', '灰', '青', '橙', '钛', '星光', '午夜色', '远峰蓝']

function money(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/* 把颜色、渠道后缀剥掉，得到“同款”标识 */
function modelKey(name) {
  let s = String(name || '')
  s = s.replace(/\((原封|激活|国补)\)/g, '')
  s = s.replace(/[（(][^（）()]{1,8}[)）]$/, '')
  COLORS.forEach(function (c) {
    s = s.split(c + '色').join('').split(c).join('')
  })
  return s.replace(/[\s\-_·]+$/g, '')
}

function countBy(list, key) {
  const map = {}
  list.forEach(function (it) {
    const v = it[key] || ''
    if (!v) return
    map[v] = (map[v] || 0) + 1
  })
  return Object.keys(map).map(function (k) { return { name: k, count: map[k] } })
}

function brandCounts(list) {
  const map = {}
  list.forEach(function (it) {
    const b = it.brand || '其他'
    map[b] = (map[b] || 0) + 1
  })
  const arr = Object.keys(map).map(function (k) { return { name: k, count: map[k] } })
  arr.sort(function (a, b) {
    const ia = BRAND_ORDER.indexOf(a.name)
    const ib = BRAND_ORDER.indexOf(b.name)
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
  })
  return arr
}

Page({
  data: {
    updatedAt: '',
    dateStr: '',
    total: 0,
    brandList: [],
    catList: [],
    tagList: [],
    priceRanges: PRICE_RANGES,
    brand: '全部',
    cat: '全部',
    tag: '全部',
    priceKey: '',
    kw: '',
    rows: [],
    pageSize: 60,
    hasMore: false,
    shown: 0,
    phone: ''
  },

  onLoad() {
    const app = getApp()
    this.app = app
    this.setData({ phone: app.globalData.phone })

    /* 订阅：启动后网络拉回当日新报价时，自动重排（不用重新发版） */
    this._onQuotes = this.build.bind(this)
    app.watchQuotes(this._onQuotes)

    this.build(app.globalData.quotes || BUNDLED)
  },

  onUnload() {
    if (this.app && this._onQuotes) this.app.offQuotes(this._onQuotes)
  },

  build(payload) {
    const items = (payload && payload.items) || []
    if (!items.length) return

    const all = items.map(function (it, i) {
      it._i = i
      it._mk = modelKey(it.name)
      return it
    })
    this.all = all

    /* 同款最低价（跟网站口径一致：同款里最便宜的那条，标出省多少） */
    const min = {}
    const min2 = {}
    all.forEach(function (it) {
      const p = Number(it.price)
      if (!isFinite(p)) return
      if (min[it._mk] === undefined || p < min[it._mk]) min[it._mk] = p
    })
    all.forEach(function (it) {
      const p = Number(it.price)
      if (!isFinite(p)) return
      if (p <= min[it._mk]) return
      if (min2[it._mk] === undefined || p < min2[it._mk]) min2[it._mk] = p
    })
    all.forEach(function (it) {
      const p = Number(it.price)
      const m2 = min2[it._mk]
      it._save = (m2 !== undefined && p === min[it._mk] && m2 - p >= 50) ? Math.round(m2 - p) : 0
    })

    const brandList = [{ name: '全部', count: all.length }].concat(brandCounts(all))
    const catList = [{ name: '全部', count: all.length }].concat(
      countBy(all, 'cat').sort(function (a, b) {
        return CAT_ORDER.indexOf(a.name) - CAT_ORDER.indexOf(b.name)
      })
    )
    const tagList = [{ name: '全部', count: all.length }].concat(countBy(all, 'tag'))

    /* 数据换了以后，原来选中的品牌/分类可能已不存在，回落到“全部” */
    const keep = function (list, cur) {
      for (let i = 0; i < list.length; i++) if (list[i].name === cur) return cur
      return '全部'
    }

    this.setData({
      updatedAt: payload.updatedAt || '',
      dateStr: (payload.updatedAt || '').slice(0, 10),
      total: all.length,
      brandList: brandList,
      catList: catList,
      tagList: tagList,
      brand: keep(brandList, this.data.brand),
      cat: keep(catList, this.data.cat),
      tag: keep(tagList, this.data.tag)
    })
    this.apply()
  },

  apply() {
    if (!this.all) return
    const kw = (this.data.kw || '').trim().toLowerCase()
    const keys = kw ? kw.split(/\s+/) : []
    const b = this.data.brand
    const c = this.data.cat
    const t = this.data.tag
    const range = this.data.priceKey

    let lo = -1
    let hi = -1
    if (range === '4000+') lo = 4000
    else if (range) {
      const parts = range.split('-')
      lo = Number(parts[0])
      hi = Number(parts[1])
    }

    const out = this.all.filter(function (it) {
      if (b !== '全部' && it.brand !== b) return false
      if (c !== '全部' && it.cat !== c) return false
      if (t !== '全部' && (it.tag || '') !== t) return false
      const p = Number(it.price)
      if (lo >= 0 && p < lo) return false
      if (hi >= 0 && p > hi) return false
      if (keys.length) {
        const text = (it.name || '').toLowerCase()
        for (let i = 0; i < keys.length; i++) {
          if (text.indexOf(keys[i]) === -1) return false
        }
      }
      return true
    })

    /* 排序：品牌序 → 价格从高到低，然后按品牌插分组头 */
    out.sort(function (x, y) {
      const ix = BRAND_ORDER.indexOf(x.brand)
      const iy = BRAND_ORDER.indexOf(y.brand)
      const rx = ix < 0 ? 99 : ix
      const ry = iy < 0 ? 99 : iy
      if (rx !== ry) return rx - ry
      return Number(y.price) - Number(x.price)
    })

    const rows = []
    let curBrand = null
    let brandCount = 0
    let headAt = -1
    out.forEach(function (it) {
      if (it.brand !== curBrand) {
        if (headAt >= 0) rows[headAt].count = brandCount
        curBrand = it.brand
        brandCount = 0
        headAt = rows.length
        rows.push({ type: 'head', key: 'h-' + it.brand, brand: it.brand, count: 0 })
      }
      brandCount++
      rows.push({
        type: 'row',
        key: 'r-' + it._i,
        idx: it._i,
        name: it.name,
        cat: it.cat,
        tag: it.tag || '',
        rawPrice: Number(it.price) || 0,
        priceText: money(it.price),
        save: it._save,
        saveText: it._save ? money(it._save) : ''
      })
    })
    if (headAt >= 0) rows[headAt].count = brandCount

    this.allRows = rows
    this.setData({
      rows: rows.slice(0, this.data.pageSize),
      hasMore: rows.length > this.data.pageSize,
      shown: Math.min(rows.length, this.data.pageSize)
    })
  },

  onKw(e) {
    this.setData({ kw: e.detail.value })
    this.apply()
  },

  clearKw() {
    this.setData({ kw: '' })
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

  pickPrice(e) {
    this.setData({ priceKey: e.currentTarget.dataset.k })
    this.apply()
  },

  reset() {
    this.setData({ brand: '全部', cat: '全部', tag: '全部', priceKey: '', kw: '' })
    this.apply()
  },

  loadMore() {
    if (!this.data.hasMore) return
    const nextLen = Math.min(this.allRows.length, this.data.rows.length + this.data.pageSize)
    this.setData({
      rows: this.allRows.slice(0, nextLen),
      hasMore: this.allRows.length > nextLen,
      shown: nextLen
    })
  },

  onReachBottom() {
    this.loadMore()
  },

  onPullDownRefresh() {
    const that = this
    if (!this.app) {
      wx.stopPullDownRefresh()
      return
    }
    this.app.refreshQuotes(function (err, d) {
      wx.stopPullDownRefresh()
      if (err) {
        wx.showToast({ title: '网络不稳，先看缓存价', icon: 'none' })
        return
      }
      wx.showToast({ title: '已更新至 ' + (d.updatedAt || ''), icon: 'none' })
    })
  },

  openDetail(e) {
    const d = e.currentTarget.dataset
    wx.navigateTo({
      url: '../detail/detail?n=' + encodeURIComponent(d.n || '') +
        '&p=' + (d.p || 0) + '&t=' + encodeURIComponent(d.tag || '')
    })
  },

  buy(e) {
    const i = e.currentTarget.dataset.i
    const it = this.all.filter(function (x) { return x._i === i })[0]
    if (!it) return
    const phone = this.data.phone
    wx.showModal({
      title: '¥' + money(it.price) + (it.tag ? '｜' + it.tag : ''),
      content: it.name + '\n\n这是当日渠道参考价，随行情变动。确认现货和最终成交价请打电话。',
      confirmText: '打电话',
      cancelText: '再看看',
      success: function (res) {
        if (res.confirm) wx.makePhoneCall({ phoneNumber: phone })
      }
    })
  },

  callPhone() {
    wx.makePhoneCall({ phoneNumber: this.data.phone })
  }
})
