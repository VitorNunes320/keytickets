using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Domain.Entities
{
    [Table("account_roles")]
    public class AccountRole
    {
        [Key]
        [Column("id")]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Column("account_id")]
        public int AccountId { get; set; }
        public Account Account { get; set; }

        [Column("role_id")]
        public int RoleId { get; set; }
        public Role Role { get; set; }
    }
} 