import { gql } from 'apollo-angular';

export const PRODUCT_CARD_FRAGMENT = gql`
  fragment ProductCardFields on Product {
    id
    slug
    name
    subtitle
    price
    compareAtPrice
    categorySlug
    categoryName
    imageUrl
    variants {
      name
      hex
    }
    stock
    featured
    rating
    reviewCount
    badge
  }
`;

export const GET_CATEGORIES = gql`
  query GetCategories {
    categories {
      id
      slug
      name
      description
      imageUrl
      sortOrder
      productCount
    }
  }
`;

export const GET_PRODUCTS = gql`
  ${PRODUCT_CARD_FRAGMENT}
  query GetProducts(
    $category: String
    $search: String
    $sort: ProductSort
    $featured: Boolean
    $minPrice: Float
    $maxPrice: Float
    $limit: Int
    $offset: Int
  ) {
    products(
      category: $category
      search: $search
      sort: $sort
      featured: $featured
      minPrice: $minPrice
      maxPrice: $maxPrice
      limit: $limit
      offset: $offset
    ) {
      total
      items {
        ...ProductCardFields
      }
    }
  }
`;

export const GET_PRODUCT_BY_SLUG = gql`
  ${PRODUCT_CARD_FRAGMENT}
  query GetProduct($slug: String!) {
    product(slug: $slug) {
      ...ProductCardFields
      description
      gallery
      specs {
        label
        value
      }
      reviews {
        id
        authorName
        rating
        comment
        verifiedPurchase
        createdAt
      }
      relatedProducts {
        ...ProductCardFields
      }
    }
  }
`;

export const GET_CART = gql`
  query GetCart($sessionId: String!) {
    cart(sessionId: $sessionId) {
      sessionId
      itemCount
      subtotal
      freeShippingThreshold
      items {
        id
        productId
        variantName
        quantity
        lineTotal
        product {
          id
          slug
          name
          subtitle
          price
          imageUrl
          stock
          categoryName
        }
      }
    }
  }
`;

export const ADD_TO_CART = gql`
  mutation AddToCart($sessionId: String!, $productId: ID!, $quantity: Int, $variantName: String) {
    addToCart(sessionId: $sessionId, productId: $productId, quantity: $quantity, variantName: $variantName) {
      sessionId
      itemCount
      subtotal
      freeShippingThreshold
      items {
        id
        productId
        variantName
        quantity
        lineTotal
        product {
          id
          slug
          name
          subtitle
          price
          imageUrl
          stock
          categoryName
        }
      }
    }
  }
`;

export const UPDATE_CART_ITEM = gql`
  mutation UpdateCartItem($sessionId: String!, $itemId: ID!, $quantity: Int!) {
    updateCartItem(sessionId: $sessionId, itemId: $itemId, quantity: $quantity) {
      sessionId
      itemCount
      subtotal
      freeShippingThreshold
      items {
        id
        productId
        variantName
        quantity
        lineTotal
        product {
          id
          slug
          name
          subtitle
          price
          imageUrl
          stock
          categoryName
        }
      }
    }
  }
`;

export const REMOVE_CART_ITEM = gql`
  mutation RemoveCartItem($sessionId: String!, $itemId: ID!) {
    removeCartItem(sessionId: $sessionId, itemId: $itemId) {
      sessionId
      itemCount
      subtotal
      freeShippingThreshold
      items {
        id
        productId
        variantName
        quantity
        lineTotal
        product {
          id
          slug
          name
          subtitle
          price
          imageUrl
          stock
          categoryName
        }
      }
    }
  }
`;

export const CREATE_ORDER = gql`
  mutation CreateOrder($input: CreateOrderInput!) {
    createOrder(input: $input) {
      id
      orderNumber
      customerName
      customerEmail
      shippingAddress {
        street
        apartment
        city
        state
        postalCode
        country
      }
      deliveryMethod
      promoCode
      subtotal
      discount
      shippingCost
      tax
      total
      status
      createdAt
      items {
        id
        productName
        productSlug
        imageUrl
        variantName
        unitPrice
        quantity
        lineTotal
      }
    }
  }
`;

export const GET_ORDER = gql`
  query GetOrder($orderNumber: String!) {
    order(orderNumber: $orderNumber) {
      id
      orderNumber
      customerName
      customerEmail
      shippingAddress {
        street
        apartment
        city
        state
        postalCode
        country
      }
      deliveryMethod
      promoCode
      subtotal
      discount
      shippingCost
      tax
      total
      status
      createdAt
      items {
        id
        productName
        productSlug
        imageUrl
        variantName
        unitPrice
        quantity
        lineTotal
      }
    }
  }
`;

export const CREATE_REVIEW = gql`
  mutation CreateReview($productId: ID!, $authorName: String!, $rating: Int!, $comment: String!) {
    createReview(productId: $productId, authorName: $authorName, rating: $rating, comment: $comment) {
      id
      authorName
      rating
      comment
      verifiedPurchase
      createdAt
    }
  }
`;

export const SUBSCRIBE_NEWSLETTER = gql`
  mutation SubscribeNewsletter($email: String!) {
    subscribeNewsletter(email: $email) {
      success
      message
    }
  }
`;

export const LOGIN = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      token
      user {
        id
        email
        fullName
        role
        createdAt
      }
    }
  }
`;

export const REGISTER = gql`
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      token
      user {
        id
        email
        fullName
        role
        createdAt
      }
    }
  }
`;

export const GET_ME = gql`
  query GetMe {
    me {
      id
      email
      fullName
      role
      createdAt
    }
  }
`;

export const GET_MY_ORDERS = gql`
  query GetMyOrders {
    myOrders {
      id
      orderNumber
      status
      subtotal
      discount
      shippingCost
      tax
      total
      createdAt
      items {
        id
        productName
        productSlug
        imageUrl
        variantName
        unitPrice
        quantity
        lineTotal
      }
    }
  }
`;

export const GET_ADMIN_DASHBOARD = gql`
  query GetAdminDashboard {
    adminStats {
      totalProducts
      lowStockProducts
      totalOrders
      totalRevenue
      totalSubscribers
      databaseMode
    }
    adminOrders {
      id
      orderNumber
      customerName
      customerEmail
      total
      status
      createdAt
      items {
        id
        productName
        quantity
      }
    }
    products(limit: 100) {
      total
      items {
        id
        slug
        name
        subtitle
        description
        price
        compareAtPrice
        categorySlug
        categoryName
        imageUrl
        stock
        featured
        badge
        rating
        reviewCount
      }
    }
  }
`;

export const CREATE_PRODUCT = gql`
  mutation CreateProduct($input: CreateProductInput!) {
    createProduct(input: $input) {
      id
      slug
      name
    }
  }
`;

export const UPDATE_PRODUCT = gql`
  mutation UpdateProduct($id: ID!, $input: UpdateProductInput!) {
    updateProduct(id: $id, input: $input) {
      id
      slug
      name
      price
      stock
      featured
      badge
    }
  }
`;

export const DELETE_PRODUCT = gql`
  mutation DeleteProduct($id: ID!) {
    deleteProduct(id: $id)
  }
`;

export const UPDATE_ORDER_STATUS = gql`
  mutation UpdateOrderStatus($id: ID!, $status: OrderStatus!) {
    updateOrderStatus(id: $id, status: $status) {
      id
      orderNumber
      status
    }
  }
`;
