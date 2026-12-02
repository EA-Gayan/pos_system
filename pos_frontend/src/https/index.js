import axios from "axios";

//api instance for making requests to the backend
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  // Show an error instead of spinning forever if the server never answers
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// Excel / PDF downloads are built on the server and can take longer
const DOWNLOAD_TIMEOUT = 60000;

//api endpoints for making requests to the backend

// Auth Endpoints
export const login = (data) => api.post("/api/user/login", data);
export const getUserData = () => api.get("/api/user");
export const logout = () => api.post("/api/user/logout");

// User Account Endpoints (admin only — there is no public sign-up)
export const getUserAccounts = () => api.get("/api/user/all");
export const createUserAccount = (data) =>
  api.post("/api/user/register", data);
export const deleteUserAccount = (userId) =>
  api.delete(`/api/user/${userId}`);

// Table Endpoints
export const updateTable = ({ tableId, ...tableData }) =>
  api.put(`/api/table/${tableId}`, tableData);
export const getTables = () => api.get("/api/table");
export const addTable = (data) => api.post("/api/table", data);
export const deleteTable = (tableId) =>
  api.delete(`/api/table/delete/${tableId}`);

// Table Cart Endpoints
export const getTableCart = (tableId) => api.get(`/api/table-cart/${tableId}`);
export const updateTableCart = (tableId, items) =>
  api.post(`/api/table-cart/${tableId}`, { items });
export const clearTableCart = (tableId) =>
  api.delete(`/api/table-cart/${tableId}`);

// Order Endpoints
export const addOrder = (data) => api.post("/api/order", data);
export const getOrders = () => api.get("/api/order");
export const getRecentOrders = () => api.get("/api/order/recentOrders");
export const updateOrderStatus = ({ orderId, orderStatus }) =>
  api.put(`/api/order/${orderId}`, { orderStatus });
export const getOrderEarning = (data) => api.post(`/api/order/earnings`, data);
export const getOrdersCount = (data) => api.post(`/api/order/count`, data);
export const getfindOrders = (data) => api.post(`/api/order/findOrders`, data);
export const exportIncomeRecord = async (type) => {
  const response = await api.get(`/api/report/income/${type}`, {
    responseType: "blob", //This tells axios to expect binary data
    timeout: DOWNLOAD_TIMEOUT,
  });

  return response;
};

// category Endpoints
export const addCategory = (data) => api.post("/api/category", data);
export const getCategories = () => api.get("/api/category");
export const deleteCategory = (categoryId) =>
  api.delete(`/api/category/delete/${categoryId}`);
export const updateCategory = ({ categoryId, ...categoryData }) =>
  api.put(`/api/category/${categoryId}`, categoryData);
export const searchCategory = (data) => api.post(`/api/category/search`, data);

// product Endpoints
export const addProduct = (data) => api.post("/api/product", data);
export const deleteProduct = (productId) =>
  api.delete(`/api/product/delete/${productId}`);
export const updateProduct = ({ productId, ...productData }) =>
  api.put(`/api/product/${productId}`, productData);
export const searchProduct = (data) => api.post(`/api/product/search`, data);

// dashboard Endpoints
export const getDashboardItemsData = () =>
  api.get("/api/dashboard/item-details");
export const getWeeklyData = () => api.get("/api/dashboard/getWeeklyData");
export const getMonthlyData = (month) =>
  api.get("/api/dashboard/getMonthlyData", { params: { month } });
// Monthly profit & loss workbook (income, expenses, net profit) as a blob
export const exportProfitReport = (month) =>
  api.get("/api/report/profit/month", {
    params: { month },
    responseType: "blob",
    timeout: DOWNLOAD_TIMEOUT,
  });
export const getBestSellingProducts = (period) =>
  api.get(`/api/dashboard/best-selling`, { params: { period } });
export const getTodaySessionSales = () =>
  api.get("/api/dashboard/session-sales");

// Expenses Record Endpoints
export const getExpenseRecords = (params) => {
  const cleanParams = params && !params.queryKey ? params : undefined;
  return api.get("/api/expenses", { params: cleanParams });
};
export const addExpenseRecord = (data) => api.post("/api/expenses", data);
export const deleteExpenseRecord = (recordId) =>
  api.delete(`/api/expenses/delete/${recordId}`);
export const updateExpenseRecord = ({ recordId, ...recordData }) =>
  api.put(`/api/expenses/${recordId}`, recordData);
export const searchExpenseRecord = (query, params) =>
  api.get(`/api/expenses/search`, { params: { query, ...params } });
export const exportExpenseRecord = async (type) => {
  const response = await api.get(`/api/report/expenses/${type}`, {
    responseType: "blob", //This tells axios to expect binary data
    timeout: DOWNLOAD_TIMEOUT,
  });

  return response;
};

export const getTotalExpenses = (data) =>
  api.post(`/api/expenses/totalExpenses`, data);
// Active employee names for the "Employee Advance" expense
export const getExpenseEmployees = () => api.get("/api/expenses/employees");

// Expense Category Endpoints (list: any user, manage: admin)
export const getExpenseCategories = () => api.get("/api/expense-category");
export const addExpenseCategory = (data) =>
  api.post("/api/expense-category", data);
export const updateExpenseCategory = ({ categoryId, ...data }) =>
  api.put(`/api/expense-category/${categoryId}`, data);
export const deleteExpenseCategory = (categoryId) =>
  api.delete(`/api/expense-category/${categoryId}`);

// Employee Management Endpoints (admin only)
// month = "YYYY-MM", asOf = local today "YYYY-MM-DD"
export const getEmployees = ({ month, asOf }) =>
  api.get("/api/employee", { params: { month, asOf } });
export const getEmployeeDetails = ({ employeeId, month, asOf }) =>
  api.get(`/api/employee/${employeeId}`, { params: { month, asOf } });
export const addEmployee = (data) => api.post("/api/employee", data);
export const updateEmployee = ({ employeeId, ...data }) =>
  api.put(`/api/employee/${employeeId}`, data);
export const deleteEmployee = (employeeId) =>
  api.delete(`/api/employee/${employeeId}`);
// Wipes attendance + withdrawals; salary counting restarts from asOf
export const clearEmployeeHistory = ({ employeeId, asOf }) =>
  api.delete(`/api/employee/${employeeId}/history`, { params: { asOf } });
export const downloadEmployeePayslip = ({ employeeId, month, asOf }) =>
  api.get(`/api/employee/${employeeId}/payslip`, {
    params: { month, asOf },
    responseType: "blob",
    timeout: DOWNLOAD_TIMEOUT,
  });
export const deleteEmployeeSalaryEntry =({ employeeId, entryId }) =>
  api.delete(`/api/employee/${employeeId}/salary-history/${entryId}`);
export const markEmployeeAttendance =({ employeeId, date, status }) =>
  api.put(`/api/employee/${employeeId}/attendance`, { date, status });
export const addEmployeeWithdrawal = ({ employeeId, ...data }) =>
  api.post(`/api/employee/${employeeId}/withdrawals`, data);
export const deleteEmployeeWithdrawal = ({ employeeId, withdrawalId }) =>
  api.delete(`/api/employee/${employeeId}/withdrawals/${withdrawalId}`);

// //print invoice endpoit
// export const printInvoice = (data) =>
//   api
//     .post(`/api/print`, data, {
//       responseType: "blob", // Tell axios to expect a PDF blob
//     })
//     .then((response) => response.data); // Return just the blob

// Print server URL (local computer with printer)
const PRINT_SERVER_URL =
  import.meta.env.VITE_PRINT_SERVER_URL || "http://192.168.1.12:3001";

// Modified printInvoice function
export const printInvoice = async (data) => {
  try {
    // Get PDF from your backend
    const response = await api.post(`/api/print`, data, {
      responseType: "blob",
    });

    const pdfBlob = response.data;

    // Convert blob to base64
    const arrayBuffer = await pdfBlob.arrayBuffer();
    const base64 = btoa(
      new Uint8Array(arrayBuffer).reduce(
        (data, byte) => data + String.fromCharCode(byte),
        "",
      ),
    );

    // Send to print server
    const printResponse = await fetch(`${PRINT_SERVER_URL}/print`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        pdfBase64: base64,
        printerName: "XP-80C", // Your printer name (optional)
      }),
    });

    if (!printResponse.ok) {
      throw new Error("Print server request failed");
    }

    const result = await printResponse.json();
    return result;
  } catch (error) {
    console.error("Print error:", error);
    throw error;
  }
};
