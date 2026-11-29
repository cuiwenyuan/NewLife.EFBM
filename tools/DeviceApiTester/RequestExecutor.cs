using System.Diagnostics;
using System.Net.Http;
using System.Text;

namespace EFBM.DeviceApiTester;

/// <summary>基于 HttpClient 调用设备入站接口；设备响应后即关闭连接，工具每次新建客户端即可。</summary>
public static class RequestExecutor
{
    public static async Task<RequestResult> ExecuteAsync(PreparedRequest request, AppConfig config, CancellationToken cancellationToken)
    {
        var result = new RequestResult
        {
            Url = request.Url,
            Method = request.Method,
            RequestBody = request.Body,
            HeaderPreview = request.HeaderPreview
        };

        using var client = new HttpClient { Timeout = TimeSpan.FromSeconds(config.TimeoutSeconds > 0 ? config.TimeoutSeconds : 10) };
        using var message = new HttpRequestMessage(new HttpMethod(request.Method), request.Url);
        foreach (var header in request.Headers)
            message.Headers.TryAddWithoutValidation(header.Key, header.Value);
        if (request.Body.Length > 0)
            message.Content = new StringContent(request.Body, Encoding.UTF8, "application/json");

        var sw = Stopwatch.StartNew();
        try
        {
            using var response = await client.SendAsync(message, cancellationToken).ConfigureAwait(true);
            result.Body = await response.Content.ReadAsStringAsync(cancellationToken).ConfigureAwait(true);
            result.StatusCode = (Int32)response.StatusCode;
            result.StatusText = response.ReasonPhrase ?? "";
        }
        catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            result.Error = $"请求超时（{config.TimeoutSeconds}s）";
        }
        catch (OperationCanceledException)
        {
            result.Error = "已取消";
        }
        catch (Exception ex)
        {
            result.Error = $"{ex.GetType().Name}: {ex.Message}";
        }
        finally
        {
            sw.Stop();
            result.ElapsedMs = sw.ElapsedMilliseconds;
        }
        return result;
    }
}
