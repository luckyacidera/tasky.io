namespace TaskManagerBackend.Models.Domain
{
    public class CheckList
    {
        public int Id { get; set; }
        public int TaskId { get; set; }
        public string Description { get; set; }
        public bool IsCompleted { get; set; } = false;

        public string? CompletedById { get; set; }
        public string? CompletedByName { get; set; }
        public DateTime? CompletedAt { get; set; }
        public int Version { get; set; }

        //Foreign Key
        public TaskItem Task { get; set; }

    }
}
