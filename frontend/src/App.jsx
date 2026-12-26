
import { useEffect, useMemo, useState } from 'react'
import './App.css'

const API_URL = '/api/products'
const ORDER_API_URL = '/api/orders'

function getCategory(name = '') {
  const value = name.toLowerCase()

  if (value.includes('laptop') || value.includes('computer')) return 'Laptops'
  if (value.includes('mobile') || value.includes('phone')) return 'Mobiles'
  if (value.includes('headphone') || value.includes('earphone')) return 'Accessories'

  return 'Other'
}

function getProductImage(name = '') {
  const category = getCategory(name)

  const images = {
    Laptops: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=700',
    Mobiles: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=700',
    Accessories: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700'
  }

  return images[category] || ''
}

function App() {
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [orderLoading, setOrderLoading] = useState(false)
  const [orderResult, setOrderResult] = useState('')

  const [form, setForm] = useState({
    name: '',
    price: '',
    quantity: ''
  })

  async function loadProducts() {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(API_URL)

      if (!response.ok) {
        throw new Error(`API returned ${response.status}`)
      }

      const data = await response.json()
      setProducts(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProducts()
  }, [])

  async function addProduct(e) {
    e.preventDefault()
    setMessage('')

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          price: Number(form.price),
          quantity: Number(form.quantity)
        })
      })

      if (!response.ok) {
        throw new Error(`Unable to save product: ${response.status}`)
      }

      setForm({ name: '', price: '', quantity: '' })
      setShowForm(false)
      setMessage('Product added successfully!')
      await loadProducts()
    } catch (err) {
      setMessage(err.message)
    }
  }

  function addToCart(product) {
    setMessage('')

    setCart(current => {
      const existing = current.find(item => item.id === product.id)
      const currentQuantity = existing?.cartQuantity ?? 0

      if (currentQuantity >= product.quantity) {
        setMessage(`Only ${product.quantity} units available.`)
        return current
      }

      if (existing) {
        return current.map(item =>
          item.id === product.id
            ? { ...item, cartQuantity: item.cartQuantity + 1 }
            : item
        )
      }

      return [...current, { ...product, cartQuantity: 1 }]
    })
  }

  function changeCartQuantity(id, change) {
    setCart(current =>
      current
        .map(item => {
          if (item.id !== id) return item

          const newQuantity = item.cartQuantity + change

          if (newQuantity <= 0) return null

          if (newQuantity > item.quantity) {
            setMessage(`Only ${item.quantity} units available.`)
            return item
          }

          return { ...item, cartQuantity: newQuantity }
        })
        .filter(Boolean)
    )
  }

  function removeFromCart(id) {
    setCart(current => current.filter(item => item.id !== id))
  }


async function placeOrder() {
  if (cart.length === 0) {
    setOrderResult('Your cart is empty.')
    return
  }

  setOrderLoading(true)
  setOrderResult('')

  try {
    const createdOrders = []

    // Submit each cart line as a separate order
    for (const item of cart) {
      const response = await fetch(ORDER_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          customerId: 1,
          productId: item.id,
          quantity: item.cartQuantity
        })
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || `Order failed: ${response.status}`)
      }

      const order = await response.json()
      createdOrders.push(order)
    }

    setOrderResult(
      `Successfully placed ${createdOrders.length} order(s)! Order IDs: ${
        createdOrders.map(order => order.id).join(', ')
      }`
    )
// Refresh products to show updated stock
await loadProducts()
    setCart([])
  } catch (err) {
    setOrderResult(`Order error: ${err.message}`)
  } finally {
    setOrderLoading(false)
  }
}


  const categories = useMemo(
    () => ['All', ...new Set(products.map(p => getCategory(p.name)))],
    [products]
  )

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesCategory =
      selectedCategory === 'All' ||
      getCategory(product.name) === selectedCategory

    return matchesSearch && matchesCategory
  })

  const cartCount = cart.reduce(
    (total, item) => total + item.cartQuantity, 0
  )

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.cartQuantity, 0
  )

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>🛒 CloudCart</h1>
          <p>Your online shopping store</p>
        </div>

        <div className="cart-badge">
          🛍️ Cart: {cartCount} item(s)
        </div>
      </header>

      <main className="container">
        <section className="products-section">
          <div className="section-heading">
            <h2>Our Products</h2>

            <button
              className="primary-button"
              onClick={() => setShowForm(!showForm)}
            >
              {showForm ? 'Cancel' : '+ Add Product'}
            </button>
          </div>

          <div className="catalogue-tools">
            <input
              className="search-input"
              type="search"
              placeholder="Search products..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            <select
              className="category-select"
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
            >
              {categories.map(category => (
                <option key={category} value={category}>
                  {category === 'All' ? 'All Categories' : category}
                </option>
              ))}
            </select>
          </div>

          {showForm && (
            <form className="product-form" onSubmit={addProduct}>
              <h3>Add a Product</h3>

              <input
                type="text"
                placeholder="Product name"
                value={form.name}
                required
                onChange={e =>
                  setForm({ ...form, name: e.target.value })
                }
              />

              <input
                type="number"
                placeholder="Price"
                min="0.01"
                step="0.01"
                value={form.price}
                required
                onChange={e =>
                  setForm({ ...form, price: e.target.value })
                }
              />

              <input
                type="number"
                placeholder="Quantity"
                min="0"
                value={form.quantity}
                required
                onChange={e =>
                  setForm({ ...form, quantity: e.target.value })
                }
              />

              <button className="primary-button" type="submit">
                Save Product
              </button>
            </form>
          )}

          {message && <p className="success-message">{message}</p>}

          {loading && <p>Loading products...</p>}

          {error && (
            <div className="error-message">
              Unable to load products: {error}
              <button onClick={loadProducts}>Retry</button>
            </div>
          )}

          {!loading && !error && (
            <div className="product-grid">
              {filteredProducts.map(product => (
                <article className="product-card" key={product.id}>
                  <div className="product-image">
                    {getProductImage(product.name) ? (
                      <img
                        src={getProductImage(product.name)}
                        alt={product.name}
                        onError={e => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    ) : (
                      <span>📦</span>
                    )}
                  </div>

                  <span className="category-label">
                    {getCategory(product.name)}
                  </span>

                  <h3>{product.name}</h3>

                  <p className="price">
                    ₹{Number(product.price).toLocaleString('en-IN')}
                  </p>

                  <p>Available: {product.quantity}</p>

                  <button
                    className="primary-button"
                    disabled={product.quantity <= 0}
                    onClick={() => addToCart(product)}
                  >
                    Add to Cart
                  </button>
                </article>
              ))}

              {filteredProducts.length === 0 && (
                <p>No matching products found.</p>
              )}
            </div>
          )}
        </section>

        <section className="cart-section">
          <h2>🛒 Your Shopping Cart</h2>

          {cart.length === 0 ? (
            <p>Your cart is empty. Add some products!</p>
          ) : (
            <>
              {cart.map(item => (
                <div className="cart-item" key={item.id}>
                  <div className="cart-product-info">
                    <strong>{item.name}</strong>
                    <p>₹{item.price} each</p>
                  </div>

                  <div className="quantity-controls">
                    <button
                      onClick={() => changeCartQuantity(item.id, -1)}
                      aria-label={`Decrease ${item.name} quantity`}
                    >
                      −
                    </button>

                    <strong>{item.cartQuantity}</strong>

                    <button
                      onClick={() => changeCartQuantity(item.id, 1)}
                      disabled={item.cartQuantity >= item.quantity}
                      aria-label={`Increase ${item.name} quantity`}
                    >
                      +
                    </button>
                  </div>

                  <strong>
                    ₹{(item.price * item.cartQuantity).toLocaleString('en-IN')}
                  </strong>

                  <button
                    className="remove-button"
                    onClick={() => removeFromCart(item.id)}
                  >
                    Remove
                  </button>
                </div>
              ))}

              <div className="cart-total">
                Total: ₹{cartTotal.toLocaleString('en-IN')}
              </div>
              <button
  className="primary-button checkout-button"
  onClick={placeOrder}
  disabled={orderLoading || cart.length === 0}
>
  {orderLoading ? 'Processing...' : 'Place Order'}
</button>

{orderResult && (
  <p className="order-result">{orderResult}</p>
)}
            </>
          )}
        </section>
      </main>

      <footer>
        CloudCart | Powered by .NET Microservices and React
      </footer>
    </div>
  )
}

export default App
