<template>
  <div class="container">
    <!-- 库存预警 -->
    <el-card v-if="stockAlerts.length > 0" class="mb-4" type="danger">
      <div class="flex items-center">
        <el-icon class="mr-2"><Warning /></el-icon>
        <span class="font-medium">库存预警</span>
      </div>
      <div class="mt-2">
        <el-alert
          v-for="alert in stockAlerts"
          :key="alert.id"
          :title="alert.message"
          type="danger"
          :closable="true"
          show-icon
          class="mb-2"
        />
      </div>
    </el-card>

    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-bold">商品列表</h1>
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon>
        新增商品
      </el-button>
    </div>

    <el-card>
      <!-- 批量操作栏 -->
      <div v-if="selectedProducts.length > 0" class="batch-actions mb-4 p-3 border rounded bg-gray-50">
        <div class="flex items-center gap-2">
          <span>已选择 {{ selectedProducts.length }} 个商品</span>
          <el-button size="small" @click="clearSelection">清空选择</el-button>
          <el-divider direction="vertical" />
          <el-button size="small" type="primary" @click="handleBatchUp">批量上架</el-button>
          <el-button size="small" type="danger" @click="handleBatchDown">批量下架</el-button>
          <el-button size="small" type="warning" @click="handleBatchEdit">批量编辑</el-button>
          <el-button size="small" type="danger" @click="handleBatchDelete">批量删除</el-button>
        </div>
      </div>

      <el-table v-loading="loading" :data="productList" style="width: 100%" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" />
        <el-table-column prop="index" label="序号" width="80" />
        <el-table-column prop="name" label="商品名称" />
        <el-table-column label="商品描述" min-width="200">
          <template #default="{ row }">
            <span class="line-clamp-2">{{ row.description || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="brand" label="品牌" width="100" />
        <el-table-column label="主图" width="120">
          <template #default="{ row }">
            <div class="flex justify-center">
              <el-image
                v-if="row.images && row.images.length > 0"
                :src="row.images[0]"
                :preview-src-list="row.images"
                fit="cover"
                style="width: 60px; height: 60px; border-radius: 8px;"
                :hide-on-click-modal="true"
                :preview-teleported="true"
                :preview-z-index="9999"
              >
                <template #error>
                  <div class="image-slot">
                    <el-icon><Picture /></el-icon>
                  </div>
                </template>
              </el-image>
              <div v-else class="image-slot">
                <el-icon><Picture /></el-icon>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="分类" width="120">
          <template #default="{ row }">
            <el-button link @click="goToCategory">
              {{ row.typeName || "-" }}
            </el-button>
          </template>
        </el-table-column>
        <el-table-column prop="price" label="价格" width="120">
          <template #default="{ row }">
            ¥{{ row.price }}
          </template>
        </el-table-column>
        <el-table-column label="库存" width="100">
          <template #default="{ row }">
            <div class="flex items-center">
              <span :class="{ 'text-red-500 font-bold': row.stock < (row.stockAlertThreshold || 10) }">
                {{ row.stock }}
              </span>
              <el-tag v-if="row.stock < (row.stockAlertThreshold || 10)" size="small" type="danger" class="ml-1">
                预警
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag
              class="cursor-pointer select-none"
              :type="row.isup ? 'success' : 'danger'"
              @click="toggleStatus(row)"
            >
              {{ row.isup ? "上架" : "下架" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="250">
          <template #default="{ row }">
            <el-button size="small" type="info" @click="openDetail(row)">
              详情
            </el-button>
            <el-divider direction="vertical" />
            <el-button size="small" type="primary" @click="openEdit(row)">
              编辑
            </el-button>
            <el-divider direction="vertical" />
            <el-button size="small" type="danger" @click="onDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-container">
        <div class="flex items-center">
          <span class="text-sm text-gray-600 mr-2">每页显示</span>
          <el-select
            v-model="pageSize"
            size="small"
            style="width: 100px"
            @change="handleSizeChange"
          >
            <el-option label="1条/页" :value="1" />
            <el-option label="2条/页" :value="2" />
            <el-option label="3条/页" :value="3" />
            <el-option label="5条/页" :value="5" />
            <el-option label="10条/页" :value="10" />
          </el-select>
          <span class="text-sm text-gray-600 ml-4">
            共 <span class="text-blue-600 font-medium">{{ total }}</span> 条数据
          </span>
        </div>

        <div class="flex items-center">
          <el-button
            :disabled="currentPage === 1"
            size="small"
            circle
            @click="goToPage(1)"
          >
            <el-icon><DArrowLeft /></el-icon>
          </el-button>
          <el-button
            :disabled="currentPage === 1"
            class="mx-1"
            size="small"
            @click="prevPage"
          >
            上一页
          </el-button>
          <el-button
            :disabled="currentPage === totalPages || totalPages === 0"
            class="mx-1"
            size="small"
            @click="nextPage"
          >
            下一页
          </el-button>
          <el-button
            :disabled="currentPage === totalPages || totalPages === 0"
            size="small"
            circle
            @click="goToPage(totalPages)"
          >
            <el-icon><DArrowRight /></el-icon>
          </el-button>
        </div>
      </div>
    </el-card>

    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑商品' : '新增商品'"
      width="520px"
      @closed="resetForm"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="商品名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入商品名称" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="品牌">
          <el-input v-model="form.brand" placeholder="请输入品牌名称" maxlength="100" />
        </el-form-item>
        <el-form-item label="分类" prop="protype_id">
          <el-select
            v-model="form.protype_id"
            placeholder="可选：选择分类"
            clearable
            filterable
            style="width: 100%"
            :loading="categoryLoading"
          >
            <el-option
              v-for="c in categoryOptions"
              :key="c.id"
              :label="c.name"
              :value="c.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="价格" prop="price">
          <el-input-number v-model="form.price" :min="0" :precision="2" :step="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="库存" prop="stock">
          <el-input-number v-model="form.stock" :min="0" :step="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="库存预警阈值">
          <el-input-number v-model="form.stockAlertThreshold" :min="0" :step="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="保质期">
          <el-date-picker
            v-model="form.shelfLife"
            type="date"
            placeholder="选择保质期"
            style="width: 100%"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item label="商品描述">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            placeholder="请输入商品描述"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="商品图片">
          <div class="space-y-4">
            <el-upload
              action="/api/products/upload"
              list-type="picture-card"
              :multiple="true"
              :file-list="uploadedImages"
              :on-success="handleImageSuccess"
              :before-upload="beforeImageUpload"
              :on-remove="handleRemoveImage"
              :headers="getUploadHeaders()"
              :limit="10"
              :on-exceed="handleExceed"
            >
              <el-icon><Plus /></el-icon>
            </el-upload>
            <div class="text-sm text-gray-500">
              支持多图上传,最多10张,每张图片不超过5MB,建议尺寸 500x500px
            </div>
          </div>
        </el-form-item>
        <el-form-item label="商品视频">
          <el-input v-model="form.videoUrl" placeholder="请输入商品视频URL" maxlength="500" />
        </el-form-item>
        <el-form-item label="上架" prop="isup">
          <el-switch v-model="form.isup" active-text="上架" inactive-text="下架" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 批量编辑弹窗 -->
    <el-dialog
      v-model="batchEditDialogVisible"
      title="批量编辑商品"
      width="520px"
      @closed="resetBatchEditForm"
    >
      <el-form ref="batchEditFormRef" :model="batchEditForm" :rules="batchEditRules" label-width="90px">
        <el-form-item label="价格">
          <el-input-number v-model="batchEditForm.price" :min="0" :precision="2" :step="1" style="width: 100%" placeholder="不修改请留空" />
        </el-form-item>
        <el-form-item label="库存">
          <el-input-number v-model="batchEditForm.stock" :min="0" :step="1" style="width: 100%" placeholder="不修改请留空" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select
            v-model="batchEditForm.protype_id"
            placeholder="不修改请留空"
            clearable
            filterable
            style="width: 100%"
            :loading="categoryLoading"
          >
            <el-option
              v-for="c in categoryOptions"
              :key="c.id"
              :label="c.name"
              :value="c.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <div class="text-sm text-gray-500">
            已选择 {{ selectedProducts.length }} 个商品，将统一修改以上字段
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="batchEditDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="batchSaving" @click="handleBatchEditSubmit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from "vue";
import { useRouter } from "vue-router";
import { Plus, DArrowLeft, DArrowRight, Picture } from "@element-plus/icons-vue";
import ProductAPI from "@/api/product";
import categoryApi from "@/api/category";
import { ElMessageBox, ElMessage } from "element-plus";
import { getUploadHeaders } from "@/utils/auth";

const router = useRouter();

const productList = reactive([]);
const total = ref(0);
const currentPage = ref(1);
const pageSize = ref(10);
const totalPages = ref(0);
const loading = ref(false);

const dialogVisible = ref(false);
const batchEditDialogVisible = ref(false);
const saving = ref(false);
const batchSaving = ref(false);
const formRef = ref(null);
const batchEditFormRef = ref(null);
const categoryLoading = ref(false);
const categoryOptions = ref([]);
const editingId = ref(null);
const filterCategoryId = ref(undefined);
const selectedProducts = ref([]);
const stockAlerts = ref([]);

// 批量编辑表单
const batchEditForm = reactive({
  price: null,
  stock: null,
  protype_id: null
});

const batchEditRules = {
  price: [{ type: 'number', min: 0, message: '价格必须大于等于0', trigger: 'change' }],
  stock: [{ type: 'number', min: 0, message: '库存必须大于等于0', trigger: 'change' }]
};

const form = reactive({
  name: "",
  description: "",
  brand: "",
  protype_id: undefined,
  price: 0,
  stock: 0,
  stockAlertThreshold: 10,
  isup: true,
  image: "", // 商品图片URL（兼容旧数据）
  shelfLife: null,
  videoUrl: "",
});

const uploadedImages = ref([]); // 多图上传的文件列表

const rules = {
  name: [{ required: true, message: "请输入商品名称", trigger: "blur" }],
  price: [{ required: true, message: "请输入价格", trigger: "change" }],
  stock: [{ required: true, message: "请输入库存", trigger: "change" }],
};

function applyListResponse(res) {
  const data = res?.data;
  const list = Array.isArray(data?.list) ? data.list : [];
  const pg = data?.pagination ?? {};
  productList.length = 0;
  // 为每个项添加序号，考虑分页
  productList.push(...list.map((item, index) => ({
    ...item,
    index: (currentPage.value - 1) * pageSize.value + index + 1
  })));
  total.value = pg.total ?? 0;
  totalPages.value = pg.pages ?? 0;
}

async function getProductList() {
  loading.value = true;
  try {
    const params = {
      currentPage: currentPage.value,
      pageSize: pageSize.value,
    };
    // 验证分类ID是否为有效数字且大于0
    if (filterCategoryId.value !== undefined && filterCategoryId.value !== null && filterCategoryId.value !== '') {
      const categoryId = Number(filterCategoryId.value);
      if (!isNaN(categoryId) && categoryId > 0) {
        params.protype_id = categoryId;
      }
    }
    const res = await ProductAPI.getList(params);
    applyListResponse(res);
  } finally {
    loading.value = false;
  }
}

async function loadCategories() {
  categoryLoading.value = true;
  try {
    const res = await categoryApi.list({ page: 1, limit: 200 });
    let categories = res.data?.list ?? [];
    
    categoryOptions.value = categories;
  } catch (error) {
    categoryOptions.value = [];
  } finally {
    categoryLoading.value = false;
  }
}

// 图片上传成功处理
function handleImageSuccess(response, file) {
  // 上传接口返回 { url: '图片地址' }
  let imageUrl = '';
  if (response && response.url) {
    imageUrl = response.url;
  } else {
    imageUrl = response?.data?.url || response?.url || URL.createObjectURL(file.raw);
  }
  // 确保图片路径正确，移除可能的/api前缀
  if (imageUrl.startsWith('/api')) {
    imageUrl = imageUrl.substring(4);
  }
  // 添加到 uploadedImages 数组
  uploadedImages.value.push({
    name: file.name,
    url: imageUrl,
    raw: file.raw, // 保留原始文件对象，用于FormData上传
  });
  ElMessage.success('图片上传成功');
}

// 图片上传前验证
function beforeImageUpload(file) {
  const isImage = file.type.startsWith('image/');
  const isLt5M = file.size / 1024 / 1024 < 5;

  if (!isImage) {
    ElMessage.error('只能上传图片文件!');
    return false;
  }
  if (!isLt5M) {
    ElMessage.error('图片大小不能超过 5MB!');
    return false;
  }
  return true;
}

// 移除图片
function handleRemoveImage(file, fileList) {
  const index = uploadedImages.value.findIndex(item => item.name === file.name);
  if (index !== -1) {
    uploadedImages.value.splice(index, 1);
  }
}

// 超出限制提示
function handleExceed(files, fileList) {
  ElMessage.warning(`最多只能上传 10 张图片，当前已选择 ${files.length + fileList.length} 张`);
}

function resetForm() {
  form.name = "";
  form.description = "";
  form.brand = "";
  form.protype_id = undefined;
  form.price = 0;
  form.stock = 0;
  form.stockAlertThreshold = 10;
  form.isup = true;
  form.image = "";
  form.shelfLife = null;
  form.videoUrl = "";
  uploadedImages.value = [];
  formRef.value?.clearValidate?.();
}

function openCreate() {
  editingId.value = null;
  resetForm();
  dialogVisible.value = true;
  loadCategories();
}

function openDetail(row) {
  router.push(`/main/product/detail/${row.id}`);
}

function openEdit(row) {
  editingId.value = row.id;
  form.name = row.name ?? "";
  form.description = row.description ?? "";
  form.brand = row.brand ?? "";
  form.protype_id = row.typeId ?? null;
  form.price = row.price ?? 0;
  form.stock = row.stock ?? 0;
  form.stockAlertThreshold = row.stockAlertThreshold ?? 10;
  form.isup = row.isup ?? true;
  form.shelfLife = row.shelfLife ?? null;
  form.videoUrl = row.videoUrl ?? "";
  // 将 row.images 转换为 uploadedImages 格式
  uploadedImages.value = (row.images || []).map((url, index) => ({
    name: `image_${index}`,
    url: url,
    // raw 字段不需要，因为图片已上传
  }));
  dialogVisible.value = true;
  loadCategories();
}

async function onSubmit() {
  try {
    await formRef.value?.validate?.();
  } catch {
    return;
  }
  saving.value = true;
  try {
    // 提取所有图片的URL
    const images = uploadedImages.value.map(item => item.url).filter(url => url && url.trim() !== '');
    const payload = {
      // 分类字段兼容
      protype_id: form.protype_id ?? null,
      name: form.name.trim(),
      description: form.description.trim(),
      brand: form.brand.trim(),
      price: form.price,
      stock: Math.floor(Number(form.stock)) || 0,
      stockAlertThreshold: Math.floor(Number(form.stockAlertThreshold)) || 10,
      isup: form.isup,
      images: images, // 多图数组
      shelfLife: form.shelfLife,
      videoUrl: form.videoUrl.trim(),
    };

    if (editingId.value) {
      await ProductAPI.update(editingId.value, payload);
    } else {
      await ProductAPI.create(payload);
    }

    dialogVisible.value = false;
    currentPage.value = 1;
    await getProductList();
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(row) {
  const newStatus = !row.isup;
  await ProductAPI.update(row.id, { isup: newStatus });
  await getProductList();
  ElMessage.success(`商品「${row.name}」已${newStatus ? '上架' : '下架'}`);
}

async function onDelete(row) {
  await ElMessageBox.confirm(`确定删除商品「${row.name}」吗？`, "提示", {
    type: "warning",
    confirmButtonText: "删除",
    cancelButtonText: "取消",
  });
  await ProductAPI.remove(row.id);
  // 若当前页删光，简单回到第一页
  if (productList.length <= 1 && currentPage.value > 1) {
    currentPage.value = currentPage.value - 1;
  }
  await getProductList();
}

// 获取库存预警
async function fetchStockAlerts() {
  try {
    const res = await ProductAPI.getStockAlerts();
    if (res.code === 200) {
      stockAlerts.value = res.data.map(item => ({
        id: item.id,
        message: `商品「${item.name}」库存不足，当前库存：${item.stock}，预警阈值：${item.stockAlertThreshold}`,
        type: 'danger'
      }));
    }
  } catch (error) {
    console.error('获取库存预警失败:', error);
    stockAlerts.value = [];
  }
}

onMounted(async () => {
  getProductList();
  loadCategories();
  await fetchStockAlerts();
});

function handleSizeChange() {
  currentPage.value = 1;
  getProductList();
}

function prevPage() {
  if (currentPage.value > 1) {
    currentPage.value--;
    getProductList();
  }
}

function nextPage() {
  if (currentPage.value < totalPages.value) {
    currentPage.value++;
    getProductList();
  }
}

function goToPage(p) {
  if (p < 1 || p > totalPages.value) return;
  if (p !== currentPage.value) {
    currentPage.value = p;
    getProductList();
  }
}

function goToCategory() {
  router.push("/main/product/category");
}

// 处理选择变化
function handleSelectionChange(selection) {
  selectedProducts.value = selection;
}

// 清空选择
function clearSelection() {
  selectedProducts.value = [];
}

// 批量上架
async function handleBatchUp() {
  if (selectedProducts.value.length === 0) {
    ElMessage.warning('请先选择商品');
    return;
  }
  
  try {
    await ElMessageBox.confirm(`确定要上架 ${selectedProducts.value.length} 个商品吗？`, "提示", {
      type: "warning",
      confirmButtonText: "确定",
      cancelButtonText: "取消",
    });
    
    const ids = selectedProducts.value.map(item => item.id);
    await ProductAPI.batchUpdate(ids, { isup: true });
    await getProductList();
    ElMessage.success(`成功上架 ${selectedProducts.value.length} 个商品`);
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量上架失败:', error);
    }
  }
}

// 批量下架
async function handleBatchDown() {
  if (selectedProducts.value.length === 0) {
    ElMessage.warning('请先选择商品');
    return;
  }
  
  try {
    await ElMessageBox.confirm(`确定要下架 ${selectedProducts.value.length} 个商品吗？`, "提示", {
      type: "warning",
      confirmButtonText: "确定",
      cancelButtonText: "取消",
    });
    
    const ids = selectedProducts.value.map(item => item.id);
    await ProductAPI.batchUpdate(ids, { isup: false });
    await getProductList();
    ElMessage.success(`成功下架 ${selectedProducts.value.length} 个商品`);
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量下架失败:', error);
    }
  }
}

// 批量删除
async function handleBatchDelete() {
  if (selectedProducts.value.length === 0) {
    ElMessage.warning('请先选择商品');
    return;
  }

  try {
    await ElMessageBox.confirm(
      `确定要删除 ${selectedProducts.value.length} 个商品吗？删除后不可恢复！`,
      "危险操作",
      { type: "error", confirmButtonText: "确认删除", cancelButtonText: "取消" }
    );

    const ids = selectedProducts.value.map(item => item.id);
    await ProductAPI.batchDelete(ids);
    clearSelection();
    await getProductList();
    ElMessage.success(`成功删除 ${ids.length} 个商品`);
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量删除失败:', error);
    }
  }
}

// 显示批量编辑弹窗
function handleBatchEdit() {
  if (selectedProducts.value.length === 0) {
    ElMessage.warning('请先选择商品');
    return;
  }
  
  resetBatchEditForm();
  batchEditDialogVisible.value = true;
}

// 重置批量编辑表单
function resetBatchEditForm() {
  batchEditForm.price = null;
  batchEditForm.stock = null;
  batchEditForm.protype_id = null;
  batchEditFormRef.value?.clearValidate?.();
}

// 提交批量编辑
async function handleBatchEditSubmit() {
  try {
    await batchEditFormRef.value?.validate?.();
  } catch {
    return;
  }
  
  const updateData = {};
  if (batchEditForm.price !== null && batchEditForm.price !== undefined) {
    updateData.price = batchEditForm.price;
  }
  if (batchEditForm.stock !== null && batchEditForm.stock !== undefined) {
    updateData.stock = batchEditForm.stock;
  }
  if (batchEditForm.protype_id !== null && batchEditForm.protype_id !== undefined) {
    updateData.protype_id = batchEditForm.protype_id;
  }
  
  if (Object.keys(updateData).length === 0) {
    ElMessage.warning('请至少修改一个字段');
    return;
  }
  
  try {
    await ElMessageBox.confirm(`确定要批量修改 ${selectedProducts.value.length} 个商品吗？`, "提示", {
      type: "warning",
      confirmButtonText: "确定",
      cancelButtonText: "取消",
    });
    
    batchSaving.value = true;
    const ids = selectedProducts.value.map(item => item.id);
    await ProductAPI.batchUpdate(ids, updateData);
    await getProductList();
    batchEditDialogVisible.value = false;
    ElMessage.success(`成功批量修改 ${selectedProducts.value.length} 个商品`);
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量编辑失败:', error);
    }
  } finally {
    batchSaving.value = false;
  }
}
</script>

<style scoped>
/* 新拟态风格已在全局样式中定义 */
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
