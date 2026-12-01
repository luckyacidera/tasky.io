import { useEffect, useState, useCallback } from "react";
import { getUsers } from "../services/userService";
import type { PaginatedUserResponse } from "../interfaces/user";

const useUsers = (isActive: string, page: number, pageSize: number, search: string) => {
  const [data, setData] = useState<PaginatedUserResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const statusFilter =
        isActive === "Active" ? true : isActive === "Inactive" ? false : null;

      const response = await getUsers(statusFilter, page, pageSize, search);
      setData(response);
    } catch (error) {
      setError("Unable to load team members. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [isActive, page, pageSize, search]); 

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
};


export default useUsers;
