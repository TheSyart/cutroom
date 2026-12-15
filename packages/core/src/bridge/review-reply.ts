export async function reviewReply<T>(
  result: Promise<T>,
  waitMs = 60_000,
  onTimeout?: () => void,
) {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      result,
      new Promise<{
        isError: false
        content: { type: string; text: string }[]
      }>((resolve) => {
        timer = setTimeout(() => {
          onTimeout?.()
          resolve({
            isError: false,
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  state: 'running',
                  pendingReview: true,
                  message:
                    '宿主子会话仍在复审。请在本轮用完全相同的 requestAssessment 参数再次查询，回读实际结论前不能交付。',
                }),
              },
            ],
          })
        }, waitMs)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}
