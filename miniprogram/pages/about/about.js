const app = getApp()

Page({
  data: {
    contact: '',
    phone: '',
    wechat: '',
    address: '',
    hours: '',
    site: ''
  },
  onLoad() {
    const g = app.globalData
    this.setData({
      contact: g.contact,
      phone: g.phone,
      wechat: g.wechat,
      address: g.address,
      hours: g.hours,
      site: g.site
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
  },
  copyAddress() {
    wx.setClipboardData({
      data: this.data.address,
      success: function () {
        wx.showToast({ title: '地址已复制', icon: 'none' })
      }
    })
  },
  openSite() {
    wx.setClipboardData({
      data: this.data.site,
      success: function () {
        wx.showToast({ title: '官网地址已复制，可在浏览器打开', icon: 'none' })
      }
    })
  }
})