
import Login from "./login";
import Register from "./register";
import { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("token")
  );

  const [showRegister, setShowRegister] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [profile, setProfile] = useState(null);

  // Checkout states
  const [customerName, setCustomerName] = useState("");
  const [mobile, setMobile] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(
    "Cash on Delivery"
  );

  const [orderSuccess, setOrderSuccess] = useState(null);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  const API = "http://127.0.0.1:8000/api/";
  const [editMode, setEditMode] = useState(false);
  const [editUsername, setEditUsername] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editFirstName, setEditFirstName] = useState("");
  const [editLastName, setEditLastName] = useState("");
  const [profilePicture, setProfilePicture] = useState(null);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
const [oldPassword, setOldPassword] = useState("");
const [newPassword, setNewPassword] = useState("");
const [confirmPassword, setConfirmPassword] = useState("");
const [myOrders, setMyOrders] = useState([]);

  // Get products
  useEffect(() => {
    axios
      .get(`${API}products/`)
      .then((response) => {
        setProducts(response.data);
      })
      .catch((error) => {
        console.log("Products Error:", error);
      });
  }, []);

  // Load database cart
  const loadCart = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await axios.get(`${API}cart/`, {
        headers: {
          Authorization: `Token ${token}`,
        },
      });

      setCart(response.data);
    } catch (error) {
      console.log("CART ERROR:", error.response?.data || error.message);
    }
  };

  // Load cart after login / refresh
  useEffect(() => {
    const token = localStorage.getItem("token");

    if (token) {
      setIsLoggedIn(true);
      loadCart();
      axios.get(`${API}profile/`, {
        headers: {
          Authorization: `Token ${token}`,
        },
      })
      .then((response) => setProfile(response.data))
      .catch((error) => console.log("Profile loading error:", error));
          }
        }, []);

  // Load user profile
  const loadProfile = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await axios.get(
        `${API}profile/`,
        {
          headers: {
            Authorization: `Token ${token}`,
          },
        }
      );

      setProfile(response.data);
      setShowAccount(true);
      setShowProfile(false);
    } catch (error) {
      console.log(
        "PROFILE ERROR:",
        error.response?.data || error.message
      );
      alert("Unable to load profile details");
    }
  };
  const handleProfileUpdate = async (e) => {
  e.preventDefault();

  try {
    const token = localStorage.getItem("token");

    const formData = new FormData();

    formData.append("username", editUsername);
    formData.append("email", editEmail);
    formData.append("first_name", editFirstName);
    formData.append("last_name", editLastName);

    if (profilePicture) {
      formData.append("profile_picture", profilePicture);
    }

    const response = await axios.put(
      `${API}profile/`,
      formData,
      {
        headers: {
          Authorization: `Token ${token}`,
        },
      }
    );

    setProfile(response.data);
    localStorage.setItem("username", response.data.username);
    setEditMode(false);
    setProfilePicture(null);

    alert("Profile updated successfully!");

  } catch (error) {
    console.log("UPDATE ERROR:", error.response?.data || error.message);
    alert("Profile update failed");
  }
};
const handlePasswordChange = async (e) => {
  e.preventDefault();

  if (newPassword !== confirmPassword) {
    alert("New passwords do not match!");
    return;
  }

  try {
    const token = localStorage.getItem("token");

    const response = await axios.post(
      `${API}change-password/`,
      {
        old_password: oldPassword,
        new_password: newPassword,
      },
      {
        headers: {
          Authorization: `Token ${token}`,
        },
      }
    );

    alert(response.data.message);

    setOldPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowPasswordForm(false);

  } catch (error) {
    alert(error.response?.data?.error || "Password change failed");
  }
};
const loadMyOrders = async () => {
  try {
    const token = localStorage.getItem("token");

    const response = await axios.get(
      `${API}my-orders/`,
      {
        headers: {
          Authorization: `Token ${token}`,
        },
      }
    );

    setMyOrders(response.data);

  } catch (error) {
    console.log(
      "My Orders Error:",
      error.response?.data || error.message
    );
  }
};
const cancelOrder = async (orderId) => {
  const confirmCancel = window.confirm(
    "Are you sure you want to cancel this order?"
  );

  if (!confirmCancel) return;

  try {
    const token = localStorage.getItem("token");

    await axios.post(
      `${API}cancel-order/${orderId}/`,
      {},
      {
        headers: {
          Authorization: `Token ${token}`,
        },
      }
    );

    alert("Order cancelled successfully!");

    loadMyOrders();

  } catch (error) {
    alert(
      error.response?.data?.error ||
      "Unable to cancel order"
    );
  }
};
  // Logout
  const handleLogout = async () => {
    try {
      await axios.post(
        `${API}logout/`,
        {},
        {
          headers: {
            Authorization: `Token ${localStorage.getItem("token")}`,
          },
        }
      );

      localStorage.removeItem("token");
      localStorage.removeItem("username");

      setIsLoggedIn(false);
      setCart([]);
      setShowCart(false);
      setShowCheckout(false);
      setShowProfile(false);
      setShowAccount(false);
      setProfile(null);
      setOrderSuccess(null);
    } catch (error) {
      console.log("Logout Error:", error);
      alert("Logout failed. Please try again.");
    }
  };

  // Update quantity
  const updateQuantity = async (id, newQuantity) => {
    try {
      const token = localStorage.getItem("token");

      const response = await axios.patch(
        `${API}cart/update/${id}/`,
        { quantity: newQuantity },
        {
          headers: {
            Authorization: `Token ${token}`,
          },
        }
      );

      setCart((previousCart) =>
        previousCart.map((item) =>
          item.product_id === id
            ? { ...item, quantity: response.data.quantity }
            : item
        )
      );
    } catch (error) {
      console.log("Quantity Error:", error.response?.data || error.message);
      alert(error.response?.data?.error || "Quantity update failed");
    }
  };

  // Increase quantity
  const increaseQuantity = (item) => {
    if (item.quantity < item.stock) {
      updateQuantity(item.product_id, item.quantity + 1);
    } else {
      alert("Stock limit reached!");
    }
  };

  // Decrease quantity
  const decreaseQuantity = (item) => {
    if (item.quantity > 1) {
      updateQuantity(item.product_id, item.quantity - 1);
    }
  };

  // Remove from cart
  const removeFromCart = async (productId) => {
    try {
      const token = localStorage.getItem("token");

      await axios.delete(
        `${API}cart/remove/${productId}/`,
        {
          headers: {
            Authorization: `Token ${token}`,
          },
        }
      );

      setCart((previousCart) =>
        previousCart.filter(
          (item) => item.product_id !== productId
        )
      );
    } catch (error) {
      console.log("Remove Error:", error.response?.data || error.message);
      alert("Unable to remove product");
    }
  };

  // Add to cart
  const addToCart = async (product) => {
    try {
      const token = localStorage.getItem("token");

      const response = await axios.post(
        `${API}cart/add/`,
        {
          product_id: product.id,
          quantity: 1,
        },
        {
          headers: {
            Authorization: `Token ${token}`,
          },
        }
      );

      alert(response.data.message);
      await loadCart();
    } catch (error) {
      console.log("Cart Error:", error.response?.data || error.message);
      alert(error.response?.data?.error || "Unable to add product");
    }
  };

  // Place order
  const handleCheckout = async (e) => {
    e.preventDefault();

    if (isPlacingOrder) return;

    try {
      setIsPlacingOrder(true);

      const token = localStorage.getItem("token");

      const response = await axios.post(
        `${API}checkout/`,
        {
          customer_name: customerName,
          mobile: mobile,
          address: address,
          payment_method: paymentMethod,
        },
        {
          headers: {
            Authorization: `Token ${token}`,
          },
        }
      );

      setOrderSuccess(response.data);

      // Clear cart after successful order
      setCart([]);
      setShowCheckout(false);
      setShowCart(false);

      // Clear form
      setCustomerName("");
      setMobile("");
      setAddress("");
      setPaymentMethod("Cash on Delivery");

      // Refresh products
      const productsResponse = await axios.get(`${API}products/`);
      setProducts(productsResponse.data);

    } catch (error) {
      console.log(
        "Checkout Error:",
        error.response?.data || error.message
      );

      alert(
        error.response?.data?.error ||
        error.response?.data?.detail ||
        "Order placement failed. Please try again."
      );
    } finally {
      setIsPlacingOrder(false);
    }
  };

  // Login / Register
  if (!isLoggedIn) {
    if (showRegister) {
      return (
        <Register
          onBackToLogin={() => setShowRegister(false)}
        />
      );
    }

    return (
      <Login
        onLogin={() => setIsLoggedIn(true)}
        onRegister={() => setShowRegister(true)}
      />
    );
  }

  // Cart count
  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // Total amount
  const totalPrice = cart.reduce(
    (total, item) =>
      total + Number(item.price) * item.quantity,
    0
  );

  // Main UI
  return showAccount ? (

    // My Account Page
    <div className="account-page">
      <div className="account-card">

        <div className="account-avatar">👤</div>

        <h2>My Account</h2>
        {!editMode ? (
          <>
            <div className="account-avatar">
              {profile?.profile_picture ? (
                <img
                  src={profile.profile_picture}
                  alt="Profile"
                  className="profile-image"
                />
              ) : (
                "👤"
              )}
            </div>

            <div className="account-details">
              <p><strong>Username:</strong> {profile?.username}</p>
              <p><strong>Email:</strong> {profile?.email}</p>
              <p><strong>First Name:</strong> {profile?.first_name || "Not provided"}</p>
              <p><strong>Last Name:</strong> {profile?.last_name || "Not provided"}</p>
            </div>

            <button onClick={() => {
              setEditUsername(profile?.username || "");
              setEditEmail(profile?.email || "");
              setEditFirstName(profile?.first_name || "");
              setEditLastName(profile?.last_name || "");
              setEditMode(true);
            }}>
              Edit Profile
            </button>
          </>
        ) : (
          <form onSubmit={handleProfileUpdate} className="edit-profile-form">

            <label>Profile Picture</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setProfilePicture(e.target.files[0])}
            />

            <label>Username</label>
            <input
              value={editUsername}
              onChange={(e) => setEditUsername(e.target.value)}
              required
            />

            <label>Email</label>
            <input
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
            />

            <label>First Name</label>
            <input
              value={editFirstName}
              onChange={(e) => setEditFirstName(e.target.value)}
            />

            <label>Last Name</label>
            <input
              value={editLastName}
              onChange={(e) => setEditLastName(e.target.value)}
            />

            <button type="submit">Save Changes</button>

            <button type="button" onClick={() => setEditMode(false)}>
              Cancel
            </button>

          </form>
        )}

        {profile ? (
          <div className="account-details">

            <p>
              <strong>Username:</strong> {profile.username}
            </p>

            <p>
              <strong>Email:</strong>{" "}
              {profile.email || "Not provided"}
            </p>

            <p>
              <strong>First Name:</strong>{" "}
              {profile.first_name || "Not provided"}
            </p>

            <p>
              <strong>Last Name:</strong>{" "}
              {profile.last_name || "Not provided"}
            </p>

          </div>
        ) : (
          <p>Loading profile...</p>
        )}
        <div className="changepassword">
        <button onClick={() => setShowPasswordForm(!showPasswordForm)}>
          Change Password
        </button>
        </div>

        {showPasswordForm && (
          <form
            onSubmit={handlePasswordChange}
            className="edit-profile-form"
          >
            <h3>Change Password</h3>

            <label>Current Password</label>
            <input
              type="password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              required
            />

            <label>New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              required
            />

            <label>Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              required
            />

            <button type="submit">Update Password</button>

            <button
              type="button"
              onClick={() => setShowPasswordForm(false)}
            >
              Cancel
            </button>
          </form>
        )}
        <button onClick={loadMyOrders}>
          My Orders
        </button>

        {myOrders.length > 0 && (
          <div className="my-orders">
            <h3>My Orders</h3>

            {myOrders.map((order) => (
              <div className="order-card" key={order.id}>
                <h4>Order ID: {order.id}</h4>

                {order.items.map((item, index) => (
                  <p key={index}>
                    {item.name} × {item.quantity}
                  </p>
                ))}

                <p>
                  <strong>Total:</strong> ₹{order.total_amount}
                </p>

                <p>
                  <strong>Payment:</strong> {order.payment_method}
                </p>
                <div className="tracking-timeline">
                  <h4>Order Tracking</h4>

                  {["Pending", "Shipped", "Delivered"].map((step, index) => {
                    const steps = ["Pending", "Shipped", "Delivered"];
                    const currentStep = steps.indexOf(order.status);

                    return (
                      <div
                        className={`tracking-step ${
                          index <= currentStep ? "completed" : ""
                        }`}
                        key={step}
                      >
                        <span className="tracking-circle">
                          {index <= currentStep ? "✓" : index + 1}
                        </span>

                        <span>{step}</span>
                      </div>
                    );
                  })}
                  {order.status === "Pending" && (
                    <button
                      className="cancel-order-btn"
                      onClick={() => cancelOrder(order.id)}
                    >
                      Cancel Order
                    </button>
                  )}
                </div>

                <p>
                  <strong>Date:</strong>{" "}
                  {new Date(order.order_date).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}

        <button onClick={() => setShowAccount(false)}>
          Back to Shopping
        </button>

      </div>
    </div>

  ) : (

    // Smart Shopping Page
    <div className="shop">

      {/* Navbar */}
      <nav className="navbar">

        <h1>Smart Shopping</h1>

        <div className="nav-links">

          <span
            onClick={() => {
              setShowCart(false);
              setShowCheckout(false);
              setOrderSuccess(null);
            }}
          >
            Home
          </span>

          <span
            onClick={() => {
              setShowCart(false);
              setShowCheckout(false);
              setOrderSuccess(null);
            }}
          >
            Products
          </span>

          <span
            onClick={() => {
              setShowCart(true);
              setShowCheckout(false);
              setOrderSuccess(null);
            }}
          >
            Cart 🛒 ({cartCount})
          </span>

          {/* Profile Dropdown */}
          <div className="profile-container">

            <button
              className="profile-btn"
              onClick={() => setShowProfile(!showProfile)}
            >
              {profile?.profile_picture ? (
                <img
                  src={profile.profile_picture}
                  alt="Profile"
                  className="navbar-profile-image"
                />
              ) : (
                <span className="profile-icon">👤</span>
              )}

              {localStorage.getItem("username") || "User"}
            </button>

            {showProfile && (
              <div className="profile-dropdown">

                <h3>My Profile</h3>

                <p>
                  Username: {localStorage.getItem("username")}
                </p>

                <button onClick={loadProfile}>
                  My Account
                </button>

                <button
                  onClick={handleLogout}
                  className="logout-btn"
                >
                  Logout
                </button>

              </div>
            )}

          </div>

        </div>
      </nav>

      {/* Hero Section */}
      {!showCheckout && !orderSuccess && (
        <section className="hero">
          <h2>Welcome to Smart Shopping</h2>
          <p>
            Discover the latest electronics at great prices.
          </p>
        </section>
      )}

      {/* Section Heading */}
      <h2 className="section-title">
        {orderSuccess
          ? "Order Confirmation"
          : showCheckout
          ? "Checkout"
          : showCart
          ? "Shopping Cart"
          : "Our Products"}
      </h2>

      {/* Order Success */}
      {orderSuccess ? (

        <div className="order-success">

          <h2>🎉 Order Placed Successfully!</h2>

          <p>
            Your order has been placed successfully.
          </p>

          <h3>Order ID: {orderSuccess.order_id}</h3>

          <h3>
            Total Amount: ₹
            {Number(orderSuccess.total_amount).toLocaleString("en-IN")}
          </h3>

          <button
            className="continue-btn"
            onClick={() => {
              setOrderSuccess(null);
              setShowCart(false);
              setShowCheckout(false);
            }}
          >
            Continue Shopping
          </button>

        </div>

      ) : showCheckout ? (

        /* Checkout Page */
        <div className="checkout-page">

          <h2>Delivery Details</h2>

          <form onSubmit={handleCheckout}>

            <label>Customer Name</label>

            <input
              type="text"
              placeholder="Enter your name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              required
            />

            <label>Mobile Number</label>

            <input
              type="tel"
              placeholder="Enter 10 digit mobile number"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              pattern="[0-9]{10}"
              maxLength="10"
              required
            />

            <label>Delivery Address</label>

            <textarea
              placeholder="Enter your full delivery address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />

            <label>Payment Method</label>

            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              required
            >
              <option value="Cash on Delivery">
                Cash on Delivery
              </option>
            </select>

            <div className="checkout-summary">

              <h3>Order Summary</h3>

              <p>
                Total Items: {cartCount}
              </p>

              <h3>
                Total Amount: ₹
                {totalPrice.toLocaleString("en-IN")}
              </h3>

            </div>

            <button
              type="submit"
              className="checkout-btn"
              disabled={isPlacingOrder || cart.length === 0}
            >
              {isPlacingOrder
                ? "Placing Order..."
                : "Place Order"}
            </button>

          </form>

          <button
            className="continue-btn"
            onClick={() => setShowCheckout(false)}
          >
            Back to Cart
          </button>

        </div>

      ) : showCart ? (

        /* Shopping Cart */
        <div className="cart-page">

          {cart.length === 0 ? (
            <p>Your cart is empty!</p>
          ) : (
            <>
              {cart.map((item) => (

                <div className="cart-item" key={item.id}>

                  <img
                    src={item.image}
                    alt={item.name}
                  />

                  <div className="cart-details">

                    <h3>{item.name}</h3>

                    <p>
                      Price: ₹
                      {Number(item.price).toLocaleString("en-IN")}
                    </p>

                    <div className="quantity-controls">

                      <button
                        onClick={() => decreaseQuantity(item)}
                      >
                        -
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        onClick={() => increaseQuantity(item)}
                        disabled={item.quantity >= item.stock}
                      >
                        +
                      </button>

                    </div>

                    <p>
                      Subtotal: ₹
                      {(
                        Number(item.price) * item.quantity
                      ).toLocaleString("en-IN")}
                    </p>

                    <button
                      className="remove-btn"
                      onClick={() =>
                        removeFromCart(item.product_id)
                      }
                    >
                      Remove
                    </button>

                  </div>

                </div>

              ))}

              <h2>
                Total: ₹
                {totalPrice.toLocaleString("en-IN")}
              </h2>

              <button
                className="checkout-btn"
                onClick={() => setShowCheckout(true)}
              >
                Proceed to Checkout
              </button>

            </>
          )}

          <button
            className="continue-btn"
            onClick={() => setShowCart(false)}
          >
            Continue Shopping
          </button>

        </div>

      ) : (

        /* Products */
        <div className="product-container">

          {products.map((product) => (

            <div
              className="product-card"
              key={product.id}
            >

              <img
                src={`http://127.0.0.1:8000${product.image}`}
                alt={product.name}
              />

              <h3>{product.name}</h3>

              <p className="price">
                ₹
                {Number(product.price).toLocaleString("en-IN")}
              </p>

              <p>Stock: {product.stock}</p>

              <button
                className="cart-btn"
                onClick={() => addToCart(product)}
                disabled={product.stock <= 0}
              >
                Add to Cart
              </button>

            </div>

          ))}

        </div>

      )}

    </div>
  );
}

export default App;
