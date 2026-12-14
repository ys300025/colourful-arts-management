
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function Settings() {
  const [businessName, setBusinessName] = useState('COLOURFUL ARTS')
  const [phone, setPhone] = useState('7066066111')
  const [address, setAddress] = useState(
    'Piliv, Tal Malshiras, Dist Solapur, Maharashtra'
  )
  const [logoPath, setLogoPath] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [file, setFile] = useState(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function showLogo(path) {
    if (!path) {
      setLogoUrl('')
      return
    }

    const { data, error } = await supabase.storage
      .from('business-assets')
      .createSignedUrl(path, 3600)

    if (!error) setLogoUrl(data.signedUrl)
  }

  useEffect(() => {
    async function loadSettings() {
      const { data, error } = await supabase
        .from('app_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle()

      if (error) {
        setMessage(error.message)
        return
      }

      if (data) {
        setBusinessName(data.business_name || '')
        setPhone(data.phone || '')
        setAddress(data.address || '')
        setLogoPath(data.logo_path || '')
        await showLogo(data.logo_path)
      }
    }

    loadSettings()
  }, [])

  async function saveSettings(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const { data: { user }, error: userError } =
      await supabase.auth.getUser()

    if (userError || !user) {
      setMessage('Please login again.')
      setLoading(false)
      return
    }

    let newLogoPath = logoPath

    if (file) {
      const extension = file.name.split('.').pop().toLowerCase()

      if (!['png', 'jpg', 'jpeg', 'svg'].includes(extension)) {
        setMessage('Please select a PNG, JPG or SVG logo.')
        setLoading(false)
        return
      }

      if (file.size > 5 * 1024 * 1024) {
        setMessage('Logo must be smaller than 5 MB.')
        setLoading(false)
        return
      }

      const path = `${user.id}/logo-${Date.now()}.${extension}`

      const { error: uploadError } = await supabase.storage
        .from('business-assets')
        .upload(path, file, { upsert: false })

      if (uploadError) {
        setMessage(uploadError.message)
        setLoading(false)
        return
      }

      newLogoPath = path
    }

    const { error } = await supabase
      .from('app_settings')
      .upsert({
        id: 1,
        owner_id: user.id,
        business_name: businessName,
        phone,
        address,
        logo_path: newLogoPath
      }, { onConflict: 'id' })

    if (error) {
      setMessage(error.message)
    } else {
      setLogoPath(newLogoPath)
      setFile(null)
      await showLogo(newLogoPath)
      setMessage('Business settings and logo saved successfully!')
    }

    setLoading(false)
  }

  return (
    <div className="module">
      <h2>Business Settings</h2>
      <p>Manage your COLOURFUL ARTS business information.</p>

      <form onSubmit={saveSettings}>
        <label>Business Logo</label>

        {logoUrl && (
          <div style={{ margin: '15px 0' }}>
            <img
              src={logoUrl}
              alt="Business Logo"
              style={{
                width: '180px',
                height: '120px',
                objectFit: 'contain',
                border: '1px solid #ddd',
                borderRadius: '8px',
                padding: '10px'
              }}
            />
          </div>
        )}

        <input
          type="file"
          accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
          onChange={e => {
            const selected = e.target.files?.[0]
            if (selected) setFile(selected)
          }}
        />

        {file && <p>Selected: {file.name}</p>}

        <label>Business Name</label>
        <input
          value={businessName}
          onChange={e => setBusinessName(e.target.value)}
          required
        />

        <label>Phone Number</label>
        <input
          value={phone}
          onChange={e => setPhone(e.target.value)}
          required
        />

        <label>Business Address</label>
        <textarea
          value={address}
          onChange={e => setAddress(e.target.value)}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Saving...' : 'Save Settings'}
        </button>
      </form>

      {message && <p className="message">{message}</p>}
    </div>
  )
}
