// 内存搜索服务（替代Elasticsearch）
class SearchService {
  constructor() {
    this.products = [];
    console.log('SearchService initialized (memory-based)');
  }
  
  // 初始化索引
  async initIndex() {
    console.log('SearchService index initialized (memory-based)');
  }
  
  // 索引商品
  async indexProduct(product) {
    if (!product || !product.id) {
      return { success: false, message: '商品信息无效' };
    }
    
    // 查找并更新现有商品
    const index = this.products.findIndex(p => p.id === product.id);
    if (index !== -1) {
      this.products[index] = product;
    } else {
      this.products.push(product);
    }
    
    return { success: true, message: '商品索引成功' };
  }
  
  // 批量索引商品
  async bulkIndexProducts(products) {
    if (!products || products.length === 0) {
      return { success: true, message: '无商品需要索引' };
    }
    
    products.forEach(product => {
      const index = this.products.findIndex(p => p.id === product.id);
      if (index !== -1) {
        this.products[index] = product;
      } else {
        this.products.push(product);
      }
    });
    
    return { success: true, message: '批量商品索引成功' };
  }
  
  // 删除商品索引
  async deleteProductIndex(productId) {
    const index = this.products.findIndex(p => p.id === productId);
    if (index !== -1) {
      this.products.splice(index, 1);
      return { success: true, message: '商品索引删除成功' };
    }
    return { success: false, message: '商品索引不存在' };
  }
  
  // 搜索商品
  async searchProducts(query, options = {}) {
    const { page = 1, size = 10, sortBy = 'createdAt', sortOrder = 'desc' } = options;
    
    let filteredProducts = [...this.products];
    
    // 应用搜索条件
    if (query.keyword) {
      const keyword = query.keyword.toLowerCase();
      filteredProducts = filteredProducts.filter(product => 
        (product.name && product.name.toLowerCase().includes(keyword)) ||
        (product.description && product.description.toLowerCase().includes(keyword)) ||
        (product.brand && product.brand.toLowerCase().includes(keyword))
      );
    }
    
    if (query.typeId) {
      filteredProducts = filteredProducts.filter(product => 
        product.typeId === parseInt(query.typeId)
      );
    }
    
    if (query.minPrice) {
      filteredProducts = filteredProducts.filter(product => 
        product.price >= parseFloat(query.minPrice)
      );
    }
    
    if (query.maxPrice) {
      filteredProducts = filteredProducts.filter(product => 
        product.price <= parseFloat(query.maxPrice)
      );
    }
    
    if (query.minStock) {
      filteredProducts = filteredProducts.filter(product => 
        product.stock >= parseInt(query.minStock)
      );
    }
    
    if (query.isup !== undefined) {
      filteredProducts = filteredProducts.filter(product => 
        product.isup === (query.isup === 'true' || query.isup === true)
      );
    }
    
    // 排序
    filteredProducts.sort((a, b) => {
      const aValue = a[sortBy];
      const bValue = b[sortBy];
      
      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    
    // 分页
    const total = filteredProducts.length;
    const start = (page - 1) * size;
    const end = start + size;
    const paginatedProducts = filteredProducts.slice(start, end);
    
    return {
      success: true,
      data: {
        list: paginatedProducts,
        pagination: {
          total,
          page,
          size,
          pages: Math.ceil(total / size)
        }
      }
    };
  }
  
  // 自动补全
  async autocomplete(prefix) {
    if (!prefix) {
      return { success: true, data: [] };
    }
    
    const suggestions = this.products
      .filter(product => product.name && product.name.toLowerCase().startsWith(prefix.toLowerCase()))
      .map(product => ({ id: product.id, name: product.name }))
      .slice(0, 10);
    
    return {
      success: true,
      data: suggestions
    };
  }
  
  // 健康检查
  async healthCheck() {
    return {
      success: true,
      message: 'SearchService (memory-based) is working'
    };
  }
}

module.exports = new SearchService();