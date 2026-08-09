const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

export const get_contests = async () => {
  try {
    const response = await fetch(
      `${BASE_URL}/api/daily-contest/contests/contests`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'applcation/json',
        },
      }
    );
    const data = await response.json();
    return data?.data;
  } catch (error) {
    throw new Error(String(error));
  }
};
